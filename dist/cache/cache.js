"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserCache = void 0;
class UserCache {
    store;
    maxItems;
    ttlMilliseconds;
    stats = {
        hits: 0,
        misses: 0,
        totalResponseTime: 0,
        requestCount: 0,
    };
    constructor(maxItems, ttlSeconds) {
        this.store = new Map();
        this.maxItems = maxItems;
        this.ttlMilliseconds = ttlSeconds * 1000;
        setInterval(() => this.removeExpiredItems(), 5000);
    }
    recordResponseTime(duration) {
        this.stats.totalResponseTime += duration;
        this.stats.requestCount++;
    }
    getStats() {
        const avgTime = this.stats.requestCount === 0
            ? 0
            : this.stats.totalResponseTime / this.stats.requestCount;
        return {
            hits: this.stats.hits,
            misses: this.stats.misses,
            size: this.store.size,
            averageResponseTime: parseFloat(avgTime.toFixed(2)),
        };
    }
    get(key) {
        if (!this.store.has(key)) {
            this.stats.misses++;
            return null;
        }
        const item = this.store.get(key);
        if (Date.now() > item.expiresAt) {
            this.store.delete(key);
            this.stats.misses++;
            return null;
        }
        this.stats.hits++;
        this.store.delete(key);
        this.store.set(key, item);
        return item.data;
    }
    set(key, data) {
        if (this.store.size >= this.maxItems) {
            const keyToRemove = this.store.keys().next().value;
            if (keyToRemove)
                this.store.delete(keyToRemove);
        }
        const expiresAt = Date.now() + this.ttlMilliseconds;
        this.store.set(key, { data, expiresAt });
    }
    removeExpiredItems() {
        const now = Date.now();
        for (const [key, item] of this.store) {
            if (now > item.expiresAt)
                this.store.delete(key);
        }
    }
    clear() {
        this.store.clear();
        this.stats.hits = 0;
        this.stats.misses = 0;
        this.stats.totalResponseTime = 0;
        this.stats.requestCount = 0;
    }
}
exports.UserCache = UserCache;
//# sourceMappingURL=cache.js.map