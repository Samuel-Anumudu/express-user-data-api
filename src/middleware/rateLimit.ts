interface RequestRecord {
  timestamps: number[];
}

export class RateLimiter {
  private requests: Map<string, RequestRecord>;
  private windowSize: number = 60000; // 1 min
  private maxRequests: number = 10;

  private burstWindow: number = 10000; // 10 sec
  private burstLimit: number = 5;

  constructor() {
    this.requests = new Map();
    // Periodic cleanup of stale IPs
    setInterval(() => this.cleanup(), 60000);
  }

  isAllowed(ip: string): { allowed: boolean; message?: string } {
    const now = Date.now();

    if (!this.requests.has(ip)) {
      this.requests.set(ip, { timestamps: [] });
    }

    const record = this.requests.get(ip)!;

    // Filter out old requests
    record.timestamps = record.timestamps.filter(
      (t) => now - t < this.windowSize,
    );

    // Global limit check
    if (record.timestamps.length >= this.maxRequests) {
      return {
        allowed: false,
        message: "Too many requests. Please try again in a minute.",
      };
    }

    // Burst limit check
    const recentRequests = record.timestamps.filter(
      (t) => now - t < this.burstWindow,
    );
    if (recentRequests.length >= this.burstLimit) {
      return {
        allowed: false,
        message: "Too many requests in a short time. Please slow down.",
      };
    }

    record.timestamps.push(now);
    return { allowed: true };
  }

  private cleanup() {
    const now = Date.now();
    for (const [ip, record] of this.requests.entries()) {
      record.timestamps = record.timestamps.filter(
        (t) => now - t < this.windowSize,
      );
      if (record.timestamps.length === 0) {
        this.requests.delete(ip);
      }
    }
  }
}
