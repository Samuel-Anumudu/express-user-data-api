"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AsyncQueue = void 0;
class AsyncQueue {
    queue = [];
    running = 0;
    concurrency;
    constructor(concurrency) {
        this.concurrency = concurrency;
    }
    add(task) {
        return new Promise((resolve, reject) => {
            this.queue.push({ task, resolve, reject });
            this.process();
        });
    }
    async process() {
        if (this.running >= this.concurrency || this.queue.length === 0)
            return;
        const item = this.queue.shift();
        if (!item)
            return;
        this.running++;
        try {
            const result = await item.task();
            item.resolve(result);
        }
        catch (error) {
            item.reject(error);
        }
        finally {
            this.running--;
            this.process();
        }
    }
}
exports.AsyncQueue = AsyncQueue;
//# sourceMappingURL=queue.js.map