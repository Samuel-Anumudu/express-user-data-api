# Express User Data API

This is a high-performance Express.js API designed to serve user data efficiently. It implements advanced caching strategies, rate limiting, and asynchronous processing to handle high traffic and simulate real-world production constraints.

## Features

- **Advanced LRU Caching**: In-memory caching with Least Recently Used eviction policy and automatic TTL (60 seconds).
- **Rate Limiting**: Dual-window token bucket algorithm to handle burst traffic (5 req/10s) and sustained load (10 req/min).
- **Request Coalescing**: Prevents "Thundering Herd" issues by merging identical concurrent requests.
- **Asynchronous Queue**: Manages database load by limiting concurrent fetch operations.
- **Monitoring**: Background logging of cache hits, misses, and response times.

## Prerequisites

- Node.js (v14 or higher)
- npm

## Installation

1.  Clone the repository:

    ```bash
    git clone <repository-url>
    cd express-user-data-api
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

## Running the Application

To start the server in development mode (with auto-reload):

```bash
npm start
```

The server will start on `http://localhost:3001`.

## API Endpoints

### Users

- `GET /users/:id` - Retrieve user by ID.
  - _Returns cached data if available._
  - _Simulates 200ms DB delay on cache miss._
- `POST /users` - Create a new user.
  - _Body:_ `{ "id": 4, "name": "Test User", "email": "test@example.com" }`

### Cache Management

- `GET /users/cache-status` - View current cache metrics (Hits, Misses, Size, Average Response Time).
- `DELETE /users/cache` - Manually clear the entire cache.

## Architecture & Strategy

### 1. Caching Strategy (LRU)

I implemented a custom Least Recently Used (LRU) cache using a JavaScript `Map`. The `Map` object preserves insertion order, which allows us to identify the oldest item (first in Map) and the newest item (last in Map) in `O(1)` time.

- **Read:** If a key exists, we return it and re-insert it at the end (marking it as recently used).
- **Write:** If the cache is full (100 items), we remove the first item (Least Recently Used) before adding the new one.
- **TTL:** A background interval runs every 5 seconds to remove expired items (older than 60s).

### 2. Rate Limiting

To protect the API from abuse, I implemented a global middleware in `src/middleware/rateLimit.ts`. It tracks request timestamps per IP address.

- **Burst Limit:** Allows max 5 requests in a 10-second window.
- **Global Limit:** Allows max 10 requests per minute.
- Requests exceeding these limits receive a `429 Too Many Requests` response.

### 3. Asynchronous Processing

To prevent database overload, I used two mechanisms:

- **Request Coalescing:** A `pendingRequests` Map tracks ongoing fetches. If multiple users request ID `1` simultaneously, only one DB call is made; others wait for the same Promise.
- **Async Queue:** All database fetches are routed through `AsyncQueue` (concurrency limit: 2). This ensures that even with high traffic for different users, the "database" is never overwhelmed by more than 2 concurrent connections.

## Testing

You can verify the behavior using Postman:

1.  **Cache Test:**
    - `GET /users/1` -> Response time ~200ms (Cache MISS).
    - `GET /users/1` -> Response time ~5ms (Cache HIT).
2.  **Rate Limit Test:**
    - Send 6 requests quickly. The 6th should fail with `429`.
3.  **Concurrency Test:**
    - Send 2 simultaneous requests for the same ID. Both return in ~200ms, but server logs show only one "Fetching..." operation.
