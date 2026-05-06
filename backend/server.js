/**
 * server.js — MoodLift Backend
 *
 * Express + Socket.IO server that:
 *  1. Serves REST API endpoints
 *  2. Manages WebSocket connections (Socket.IO)
 *  3. Spawns and communicates with the Python mood engine
 */

"use strict";

require("dotenv").config();

const http         = require("http");
const express      = require("express");
const cors         = require("cors");
const morgan       = require("morgan");
const { Server }   = require("socket.io");

const bridge       = require("./src/services/pythonBridge");
const moodSocket   = require("./src/socket/moodSocket");
const healthRoute  = require("./src/routes/health");
const moodRoute    = require("./src/routes/mood");
const sessionRoute = require("./src/routes/session");
const errorHandler = require("./src/middleware/errorHandler");

// ── Config ───────────────────────────────────────────────────────────────────
const PORT         = parseInt(process.env.PORT) || 3001;
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());

// ── Express ──────────────────────────────────────────────────────────────────
const app = express();
const httpServer = http.createServer(app);

app.use(cors({ origin: CORS_ORIGINS, credentials: true }));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: false }));

// ── REST Routes ───────────────────────────────────────────────────────────────
app.use("/api/health",  healthRoute);
app.use("/api/mood",    moodRoute);
app.use("/api/session", sessionRoute);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found", path: req.path });
});

app.use(errorHandler);

// ── Socket.IO ─────────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin:  CORS_ORIGINS,
    methods: ["GET", "POST"],
  },
  // Increase buffer size for binary frame data
  maxHttpBufferSize: 5 * 1024 * 1024, // 5 MB
  pingTimeout:  60000,
  pingInterval: 25000,
});

moodSocket.setup(io);

// ── Start Python bridge (pre-warm) ────────────────────────────────────────────
bridge.start();

// ── Start HTTP server ─────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`\n🟢  MoodLift backend listening on http://localhost:${PORT}`);
  console.log(`    CORS origins: ${CORS_ORIGINS.join(", ")}`);
  console.log(`    Python engine: ${process.env.PYTHON_ENGINE_DIR || "../python-engine"}\n`);
});

// ── Graceful shutdown ─────────────────────────────────────────────────────────
function shutdown(signal) {
  console.log(`\n[Server] ${signal} received — shutting down…`);
  bridge.stop();
  httpServer.close(() => {
    console.log("[Server] HTTP server closed.");
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled Rejection]", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Uncaught Exception]", err.message);
});
