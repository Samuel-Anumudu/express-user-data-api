import express from "express";
import userRoutes from "./routes/userRoute";
import { RateLimiter } from "./middleware/rateLimit";

const app = express();
const rateLimiter = new RateLimiter();

app.use(express.json());

// Global Rate Limiter
app.use((req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const check = rateLimiter.isAllowed(String(ip));
  if (!check.allowed) {
    res.status(429).json({ error: check.message });
    return;
  }

  next();
});

app.use("/users", userRoutes);

app.get("/", (req, res) => {
  res.send(`
    <h1>Express User Data API</h1>
    <p>Welcome! This API demonstrates advanced caching, rate limiting, and async processing.</p>
    <ul>
      <li>GET /users/:id - Fetch user data</li>
      <li>GET /users/cache-status - View cache metrics</li>
    </ul>
  `);
});

app.listen(3001, () => {
  console.log("Server running at http://localhost:3001/");
});
