/**
 * moodSocket.js
 *
 * Handles all Socket.IO events between the React frontend and the Python bridge.
 * Each connected client can send webcam frames; detection results are broadcast back.
 */

"use strict";

const bridge = require("../services/pythonBridge");

// In-memory session state
const state = {
  sessionActive:  false,
  sessionStart:   null,
  sessionId:      null,
  moodHistory:    [],   // last 200 detection results
  currentMood:    null,
  frameCount:     0,
  detectionCount: 0,
};

const MAX_HISTORY = 200;

function setup(io) {
  // ── Forward Python detections to all connected clients ──────────────────
  bridge.on("detection", (data) => {
    state.detectionCount++;

    if (data.faces && data.faces.length > 0) {
      const primary = data.faces[0];
      state.currentMood = primary.emotion;

      const entry = {
        timestamp:  data.timestamp,
        emotion:    primary.emotion,
        scores:     primary.scores,
        feedback:   primary.feedback,
        faceCount:  data.face_count,
      };
      state.moodHistory.push(entry);
      if (state.moodHistory.length > MAX_HISTORY) {
        state.moodHistory.shift();
      }

      io.emit("mood:update", {
        ...entry,
        sessionId:      state.sessionId,
        detectionCount: state.detectionCount,
        frameCount:     state.frameCount,
      });
    } else {
      // No face detected
      io.emit("mood:no_face", {
        timestamp:  data.timestamp,
        frameCount: state.frameCount,
      });
    }
  });

  bridge.on("ready", () => {
    io.emit("python:ready");
  });

  bridge.on("disconnected", () => {
    io.emit("python:disconnected");
  });

  bridge.on("python_error", (err) => {
    io.emit("python:error", { error: err });
  });

  bridge.on("fatal", (err) => {
    io.emit("python:fatal", { error: err });
  });

  // ── Client connection ────────────────────────────────────────────────────
  io.on("connection", (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Send current state immediately on connect
    socket.emit("session:state", {
      sessionActive:  state.sessionActive,
      sessionId:      state.sessionId,
      sessionStart:   state.sessionStart,
      currentMood:    state.currentMood,
      detectionCount: state.detectionCount,
      pythonReady:    bridge.ready,
    });

    // ── Webcam frame from browser ──────────────────────────────────────────
    socket.on("frame", (data) => {
      if (!state.sessionActive) return;
      state.frameCount++;

      let jpegBuffer;
      if (Buffer.isBuffer(data)) {
        jpegBuffer = data;
      } else if (data instanceof Uint8Array) {
        jpegBuffer = Buffer.from(data);
      } else if (typeof data === "string") {
        // base64-encoded JPEG
        const b64 = data.replace(/^data:image\/\w+;base64,/, "");
        jpegBuffer = Buffer.from(b64, "base64");
      } else {
        return;
      }

      bridge.sendFrame(jpegBuffer);
    });

    // ── Session control ───────────────────────────────────────────────────
    socket.on("session:start", (opts, ack) => {
      const { v4: uuidv4 } = require("uuid");
      state.sessionActive  = true;
      state.sessionId      = uuidv4();
      state.sessionStart   = Date.now();
      state.moodHistory    = [];
      state.frameCount     = 0;
      state.detectionCount = 0;
      state.currentMood    = null;

      if (!bridge.ready) bridge.start();

      io.emit("session:started", {
        sessionId:  state.sessionId,
        startedAt:  state.sessionStart,
      });
      if (typeof ack === "function") ack({ ok: true, sessionId: state.sessionId });
      console.log(`[Session] Started: ${state.sessionId}`);
    });

    socket.on("session:stop", (_, ack) => {
      state.sessionActive = false;
      io.emit("session:stopped", { sessionId: state.sessionId });
      if (typeof ack === "function") ack({ ok: true });
      console.log(`[Session] Stopped: ${state.sessionId}`);
    });

    // ── History request ───────────────────────────────────────────────────
    socket.on("history:get", (_, ack) => {
      if (typeof ack === "function") ack({ history: state.moodHistory });
    });

    socket.on("disconnect", (reason) => {
      console.log(`[Socket] Client disconnected: ${socket.id} (${reason})`);
    });
  });
}

// Expose read-only state for REST routes
function getState() {
  return { ...state };
}

module.exports = { setup, getState };
