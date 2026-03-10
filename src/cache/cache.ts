type CacheItem<T> = {
  data: T;
  expiresAt: number;
};

export class UserCache<T> {
  // Map preserves insertion order, crucial for LRU implementation
  private store: Map<string, CacheItem<T>>;

  private readonly maxItems: number;
  private readonly ttlMilliseconds: number;

  // Stats for monitoring
  public stats = {
    hits: 0,
    misses: 0,
    totalResponseTime: 0,
    requestCount: 0,
  };

  constructor(maxItems: number, ttlSeconds: number) {
    this.store = new Map();
    this.maxItems = maxItems;
    this.ttlMilliseconds = ttlSeconds * 1000;

    // Auto-cleanup every 5 seconds
    setInterval(() => this.removeExpiredItems(), 5000);
  }

  recordResponseTime(duration: number) {
    this.stats.totalResponseTime += duration;
    this.stats.requestCount++;
  }

  getStats() {
    const avgTime =
      this.stats.requestCount === 0
        ? 0
        : this.stats.totalResponseTime / this.stats.requestCount;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.store.size,
      averageResponseTime: parseFloat(avgTime.toFixed(2)),
    };
  }

  get(key: string): T | null {
    if (!this.store.has(key)) {
      this.stats.misses++;
      return null;
    }

    const item = this.store.get(key)!;

    // Check expiry
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;

    // LRU Refresh: Delete and re-add to move it to the end (MRU position)
    this.store.delete(key);
    this.store.set(key, item);

    return item.data;
  }

  set(key: string, data: T): void {
    // Eviction: If full, remove the first item (LRU)
    if (this.store.size >= this.maxItems) {
      const keyToRemove = this.store.keys().next().value;
      if (keyToRemove) this.store.delete(keyToRemove);
    }

    const expiresAt = Date.now() + this.ttlMilliseconds;
    this.store.set(key, { data, expiresAt });
  }

  private removeExpiredItems() {
    const now = Date.now();
    for (const [key, item] of this.store) {
      if (now > item.expiresAt) this.store.delete(key);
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
