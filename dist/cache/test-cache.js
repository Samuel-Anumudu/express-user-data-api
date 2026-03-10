"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cache_1 = require("./cache");
const cache = new cache_1.UserCache(3, 2);
console.log("--- START TEST ---");
console.log("Adding A, B, C...");
cache.set("A", "User A");
cache.set("B", "User B");
cache.set("C", "User C");
console.log("Accessing A:", cache.get("A"));
console.log("Adding D (Cache is full, eviction should happen)...");
cache.set("D", "User D");
console.log("Is B in cache?", cache.get("B"));
console.log("Is A in cache?", cache.get("A"));
console.log("Is D in cache?", cache.get("D"));
console.log("Waiting 3 seconds for expiration...");
setTimeout(() => {
    console.log("Is A in cache (after expiry)?", cache.get("A"));
    console.log("--- END TEST ---");
}, 3000);
//# sourceMappingURL=test-cache.js.map