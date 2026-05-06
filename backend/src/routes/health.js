/**
 * routes/health.js
 */
"use strict";
const router = require("express").Router();
const bridge = require("../services/pythonBridge");

router.get("/", (req, res) => {
  res.json({
    status:      "ok",
    uptime:      process.uptime(),
    pythonReady: bridge.ready,
    timestamp:   new Date().toISOString(),
    version:     "1.0.0",
  });
});

module.exports = router;
