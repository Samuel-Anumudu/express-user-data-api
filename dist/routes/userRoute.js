"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const data_1 = require("../mockUsers/data");
const cache_1 = require("../cache/cache");
const queue_1 = require("../queue/queue");
const router = express_1.default.Router();
const CACHE_CAPACITY = 100;
const CACHE_TTL_SECONDS = 60;
const DB_CONCURRENCY = 2;
const userCache = new cache_1.UserCache(CACHE_CAPACITY, CACHE_TTL_SECONDS);
const dbQueue = new queue_1.AsyncQueue(DB_CONCURRENCY);
const pendingRequests = new Map();
setInterval(() => {
    const stats = userCache.getStats();
    console.log(`[MONITOR] ${new Date().toISOString()} | Hits: ${stats.hits} | Misses: ${stats.misses} | AvgTime: ${stats.averageResponseTime}ms`);
}, 10000);
function sendResponse(res, data, cacheStatus) {
    res.setHeader("X-Cache", cacheStatus);
    res.json(data);
}
function fetchFromDatabase(id) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                console.log(`Fetching user ${id} from DB...`);
                const user = (0, data_1.getUser)(id);
                resolve(user);
            }
            catch (error) {
                reject(error);
            }
        }, 200);
    });
}
async function fetchUserWithCoalescing(id, key) {
    if (pendingRequests.has(key)) {
        return pendingRequests.get(key);
    }
    const fetchPromise = dbQueue.add(() => fetchFromDatabase(id));
    pendingRequests.set(key, fetchPromise);
    try {
        const user = await fetchPromise;
        userCache.set(key, user);
        return user;
    }
    finally {
        pendingRequests.delete(key);
    }
}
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
        (0, data_1.addUser)(user);
        userCache.set(user.id.toString(), user);
        res.status(201).json({ message: "User created successfully", user });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
router.get("/:id", async (req, res) => {
    const start = Date.now();
    const id = parseInt(req.params.id);
    const key = id.toString();
    res.on("finish", () => {
        userCache.recordResponseTime(Date.now() - start);
    });
    try {
        const cachedUser = userCache.get(key);
        if (cachedUser) {
            return sendResponse(res, cachedUser, "HIT");
        }
        const isWaiting = pendingRequests.has(key);
        const user = await fetchUserWithCoalescing(id, key);
        const status = isWaiting ? "HIT-WAIT" : "MISS";
        sendResponse(res, user, status);
    }
    catch (error) {
        res.status(404).json({ error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=userRoute.js.map