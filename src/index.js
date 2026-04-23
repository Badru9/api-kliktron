import express from 'express';
import cors from 'cors';
import { sanitizeRequest, limitBodySize } from './middleware/sanitize.js';

import userRouter from './api/user.js';
import productRouter from './api/product.js';

const app = express();
const port = process.env.PORT || 4000;

// ─── Global Middleware ───────────────────────────────────────────────────────
app.use(limitBodySize(100_000)); // 100KB max body
app.use(express.json());
app.use(cors());
app.use(sanitizeRequest); // Sanitize & block SQL injection on every request

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'api-kliktron',
    version: '1.0.0',
    endpoints: {
      users: '/api/v1/users',
      products: '/api/v1/products',
    },
  });
});

// ─── Route Mounting ──────────────────────────────────────────────────────────
app.use('/api/v1/users', userRouter);
app.use('/api/v1/products', productRouter);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found.` });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err.stack || err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.',
  });
});

// ─── Start Server ────────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`🚀 api-kliktron running on http://localhost:${port}`);
  console.log(`📦 Products API: http://localhost:${port}/api/v1/products`);
  console.log(`👤 Users API:    http://localhost:${port}/api/v1/users`);
});
