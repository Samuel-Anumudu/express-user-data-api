"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const data_1 = require("../mockUsers/data");
const cache_1 = require("../cache/cache");
const router = express_1.default.Router();
const userCache = new cache_1.UserCache(101, 60);
const pendingRequests = new Map();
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
    const fetchPromise = fetchFromDatabase(id);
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
router.get("/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const key = id.toString();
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
router.get("/cache-status", (req, res) => {
    res.json(userCache.stats);
});
router.delete("/cache", (req, res) => {
    userCache.clear();
    res.json({ message: "Cache cleared successfully" });
});
exports.default = router;
//# sourceMappingURL=user.js.map