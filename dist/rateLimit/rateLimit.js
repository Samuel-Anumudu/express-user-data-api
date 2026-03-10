"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
class RateLimiter {
    requests;
    windowSize = 60000;
    maxRequests = 10;
    burstWindow = 10000;
    burstLimit = 5;
    constructor() {
        this.requests = new Map();
        setInterval(() => {
            this.cleanup();
        }, 60000);
    }
    isAllowed(ip) {
        const now = Date.now();
        if (!this.requests.has(ip)) {
            this.requests.set(ip, { timestamps: [] });
        }
        const record = this.requests.get(ip);
        record.timestamps = record.timestamps.filter((timestamp) => now - timestamp < this.windowSize);
        if (record.timestamps.length >= this.maxRequests) {
            return {
                allowed: false,
                message: "Too many requests. Please try again in a minute.",
            };
        }
        const recentRequests = record.timestamps.filter((t) => now - t < this.burstWindow);
        if (recentRequests.length >= this.burstLimit) {
            return {
                allowed: false,
                message: "Too many requests in a short time. Please slow down.",
            };
        }
        record.timestamps.push(now);
        return { allowed: true };
    }
    cleanup() {
        const now = Date.now();
        for (const [ip, record] of this.requests.entries()) {
            if (record.timestamps.length === 0) {
                this.requests.delete(ip);
                continue;
            }
            record.timestamps = record.timestamps.filter((t) => now - t < this.windowSize);
            if (record.timestamps.length === 0) {
                this.requests.delete(ip);
            }
        }
    }
}
exports.RateLimiter = RateLimiter;
//# sourceMappingURL=rateLimit.js.map