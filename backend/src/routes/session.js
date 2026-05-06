/**
 * routes/session.js
 */
"use strict";
const router   = require("express").Router();
const { getState } = require("../socket/moodSocket");
const bridge       = require("../services/pythonBridge");

// GET /api/session/status
router.get("/status", (req, res) => {
  const { sessionActive, sessionId, sessionStart, frameCount, detectionCount } = getState();
  res.json({
    sessionActive,
    sessionId,
    sessionStart,
    frameCount,
    detectionCount,
    pythonReady: bridge.ready,
  });
});

// POST /api/session/start  (fallback REST; prefer WebSocket)
router.post("/start", (req, res) => {
  bridge.start();
  res.json({ ok: true, message: "Use WebSocket session:start for full functionality" });
});

// POST /api/session/stop
router.post("/stop", (req, res) => {
  res.json({ ok: true });
});

module.exports = router;
