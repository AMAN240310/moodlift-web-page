/**
 * routes/mood.js
 */
"use strict";
const router   = require("express").Router();
const { getState } = require("../socket/moodSocket");

// GET /api/mood/current
router.get("/current", (req, res) => {
  const { currentMood, moodHistory, detectionCount } = getState();
  const latest = moodHistory[moodHistory.length - 1] || null;
  res.json({ currentMood, latest, detectionCount });
});

// GET /api/mood/history?limit=50
router.get("/history", (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  const { moodHistory } = getState();
  res.json({ history: moodHistory.slice(-limit), total: moodHistory.length });
});

// GET /api/mood/stats
router.get("/stats", (req, res) => {
  const { moodHistory, sessionStart, detectionCount } = getState();
  const counts = {};
  for (const entry of moodHistory) {
    counts[entry.emotion] = (counts[entry.emotion] || 0) + 1;
  }
  const total = moodHistory.length || 1;
  const percentages = Object.fromEntries(
    Object.entries(counts).map(([k, v]) => [k, Math.round((v / total) * 100)])
  );
  res.json({
    emotionCounts:      counts,
    emotionPercentages: percentages,
    detectionCount,
    sessionDuration:    sessionStart ? Date.now() - sessionStart : 0,
  });
});

module.exports = router;
