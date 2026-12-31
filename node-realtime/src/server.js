const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const axios      = require('axios');

const INTERNAL_SECRET  = process.env.INTERNAL_SECRET || '';
const LARAVEL_API_URL  = process.env.LARAVEL_API_URL || 'http://localhost:8000';
const FRONTEND_ORIGIN  = process.env.FRONTEND_URL    || 'http://localhost:5173';

/**
 * Build and return { app, httpServer, io } so tests can reuse them.
 */
function createServer() {
  const app        = express();
  const httpServer = http.createServer(app);
  const io         = new Server(httpServer, {
    cors: {
      origin: FRONTEND_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  app.use(express.json());

  // ── Health check ────────────────────────────────────────────────────────
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // ── Internal relay endpoint (called by Laravel only) ────────────────────
  app.post('/internal/notify', (req, res) => {
    const secret         = req.headers['x-internal-secret'];
    const configuredSecret = process.env.INTERNAL_SECRET || '';

    if (!configuredSecret || secret !== configuredSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { userId, title, message, type, link } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const room = `user:${userId}`;
    io.to(room).emit('notification', { title, message, type, link });

    console.log(`[notify] → room ${room} | type=${type}`);
    return res.json({ ok: true });
  });

  // ── Socket.IO connection ─────────────────────────────────────────────────
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;

    if (!token) {
      return next(new Error('No token provided'));
    }

    try {
      const { data } = await axios.get(`${LARAVEL_API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000,
      });

      socket.userId = String(data.id);
      return next();
    } catch {
      return next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const room = `user:${socket.userId}`;
    socket.join(room);
    console.log(`[socket] connected userId=${socket.userId} socketId=${socket.id}`);

    socket.on('disconnect', () => {
      console.log(`[socket] disconnected userId=${socket.userId}`);
    });
  });

  return { app, httpServer, io };
}

module.exports = { createServer };
