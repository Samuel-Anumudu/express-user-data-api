type Task<T> = () => Promise<T>;

export class AsyncQueue {
  private queue: Array<{
    task: Task<any>;
    resolve: (value: any) => void;
    reject: (reason: any) => void;
  }> = [];

  private running: number = 0;
  private concurrency: number;

  constructor(concurrency: number) {
    this.concurrency = concurrency;
  }

  // Adds a task to the queue and returns a promise for its result
  add<T>(task: Task<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.process();
    });
  }

  private async process() {
    if (this.running >= this.concurrency || this.queue.length === 0) return;

    const item = this.queue.shift();
    if (!item) return;

    this.running++;

    try {
      const result = await item.task();
      item.resolve(result);
    } catch (error) {
      item.reject(error);
    } finally {
      this.running--;
      this.process(); // Trigger next task
    }
  }
}
