const http = require('http');
const { Server } = require('socket.io');
const config = require('./config/env');
const app = require('./app');
const { initSocket } = require('./sockets/chatSocket');

const PORT = config.port || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

initSocket(io);

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   Sales Management System - Backend Server                                   ║
║                                                                              ║
║   Server running in ${config.nodeEnv} mode on port ${PORT}                        ║
║   Health check: http://localhost:${PORT}/health                                ║
║   API Base URL: http://localhost:${PORT}/api/v1                                ║
║   WebSocket:    ws://localhost:${PORT}                                         ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err.message);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  io.close();
  server.close(() => process.exit(0));
});

module.exports = { server, io };
