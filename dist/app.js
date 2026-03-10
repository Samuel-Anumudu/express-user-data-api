"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const userRoute_1 = __importDefault(require("./routes/userRoute"));
const rateLimit_1 = require("./middleware/rateLimit");
const app = (0, express_1.default)();
const rateLimiter = new rateLimit_1.RateLimiter();
app.use(express_1.default.json());
app.use((req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const check = rateLimiter.isAllowed(String(ip));
    if (!check.allowed) {
        res.status(429).json({ error: check.message });
        return;
    }
    next();
});
app.use("/users", userRoute_1.default);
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
//# sourceMappingURL=app.js.map