import express from "express";
import { addUser, getUser, User } from "../mockUsers/data";
import { UserCache } from "../cache/cache";
import { AsyncQueue } from "../queue/queue";

const router = express.Router();

// Configuration
const CACHE_CAPACITY = 100;
const CACHE_TTL_SECONDS = 60;
const DB_CONCURRENCY = 2;

const userCache = new UserCache<User>(CACHE_CAPACITY, CACHE_TTL_SECONDS);
const dbQueue = new AsyncQueue(DB_CONCURRENCY);
const pendingRequests = new Map<string, Promise<User>>();

// --- Monitoring ---
// Log stats every 10 seconds to simulate a monitoring agent
setInterval(() => {
  const stats = userCache.getStats();
  console.log(
    `[MONITOR] ${new Date().toISOString()} | Hits: ${stats.hits} | Misses: ${stats.misses} | AvgTime: ${stats.averageResponseTime}ms`,
  );
}, 10000);

// --- Helpers ---
function sendResponse(res: express.Response, data: any, cacheStatus: string) {
  res.setHeader("X-Cache", cacheStatus);
  res.json(data);
}

function fetchFromDatabase(id: number): Promise<User> {
  return new Promise((resolve, reject) => {
    // Simulate DB latency
    setTimeout(() => {
      try {
        // Log to demonstrate request coalescing (only one log per unique ID)
        console.log(`Fetching user ${id} from DB...`);
        const user = getUser(id);
        resolve(user);
      } catch (error) {
        reject(error);
      }
    }, 200);
  });
}

// Request Coalescing Logic
// Ensures we don't hit the DB multiple times for the same ID simultaneously
async function fetchUserWithCoalescing(id: number, key: string): Promise<User> {
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key)!;
  }

  // Queue the DB fetch to respect concurrency limits
  const fetchPromise = dbQueue.add(() => fetchFromDatabase(id));

  pendingRequests.set(key, fetchPromise);

  try {
    const user = await fetchPromise;
    userCache.set(key, user);
    return user;
  } finally {
    pendingRequests.delete(key);
  }
}

// --- Routes ---
router.get("/cache-status", (req, res) => {
  res.json(userCache.getStats());
});

router.delete("/cache", (req, res) => {
  userCache.clear();
  res.json({ message: "Cache cleared successfully" });
});

router.post("/", (req, res) => {
  try {
    const user = req.body;
    addUser(user);
    // Optimistic caching
    userCache.set(user.id.toString(), user);
    res.status(201).json({ message: "User created successfully", user });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.get("/:id", async (req, res) => {
  const start = Date.now();
  const id = parseInt(req.params.id);
  const key = id.toString();

  // Metric tracking
  res.on("finish", () => {
    userCache.recordResponseTime(Date.now() - start);
  });

  try {
    // 1. Cache Check
    const cachedUser = userCache.get(key);
    if (cachedUser) {
      return sendResponse(res, cachedUser, "HIT");
    }

    // 2. Coalesced Fetch
    const isWaiting = pendingRequests.has(key);
    const user = await fetchUserWithCoalescing(id, key);

    const status = isWaiting ? "HIT-WAIT" : "MISS";
    sendResponse(res, user, status);
  } catch (error) {
    res.status(404).json({ error: (error as Error).message });
  }
});

export default router;
