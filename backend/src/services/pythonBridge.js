/**
 * pythonBridge.js
 *
 * Spawns web_bridge.py as a child process and provides methods to:
 *  - send JPEG frame bytes (with 4-byte length prefix)
 *  - receive JSON lines from Python stdout
 *  - emit events to registered listeners
 *  - restart the process on crash
 */

"use strict";

const { spawn }    = require("child_process");
const path         = require("path");
const EventEmitter = require("events");

const ENGINE_DIR = path.resolve(
  __dirname,
  "..",
  "..",
  process.env.PYTHON_ENGINE_DIR || "../python-engine"
);

const PYTHON_BIN = process.env.PYTHON_BIN || "python";

class PythonBridge extends EventEmitter {
  constructor() {
    super();
    this._proc       = null;
    this._ready      = false;
    this._restarting = false;
    this._restartTimer = null;
    this._lineBuffer = "";
    this._frameQueue = [];      // pending frames while process restarts
    this._maxQueue   = 5;       // drop old frames if queue grows
  }

  /** Start the Python process */
  start() {
    if (this._proc) return;

    const scriptPath = path.join(ENGINE_DIR, "web_bridge.py");

    console.log(`[PythonBridge] Spawning: ${PYTHON_BIN} ${scriptPath}`);

    const env = {
      ...process.env,
      MOODLIFT_BACKEND:  process.env.MOODLIFT_BACKEND  || "auto",
      MOODLIFT_DETECTOR: process.env.MOODLIFT_DETECTOR || "auto",
      MOODLIFT_ROTATE_S: process.env.MOODLIFT_ROTATE_S || "5.0",
      // Suppress TensorFlow warnings that pollute stdout
      TF_CPP_MIN_LOG_LEVEL: "3",
      PYTHONUNBUFFERED: "1",
    };

    this._proc = spawn(PYTHON_BIN, [scriptPath], {
      cwd:   ENGINE_DIR,
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    this._proc.stdout.setEncoding("utf8");
    this._proc.stdout.on("data", (chunk) => this._handleStdout(chunk));

    this._proc.stderr.on("data", (data) => {
      // Python stderr is logged but NOT treated as an error unless fatal
      const msg = data.toString().trim();
      if (msg) console.warn(`[Python] ${msg}`);
    });

    this._proc.on("close", (code, signal) => {
      console.warn(`[PythonBridge] Process exited (code=${code}, signal=${signal})`);
      this._ready = false;
      this._proc  = null;
      this.emit("disconnected");
      this._scheduleRestart();
    });

    this._proc.on("error", (err) => {
      console.error("[PythonBridge] Spawn error:", err.message);
      this.emit("error", err);
    });
  }

  /** Stop the Python process cleanly */
  stop() {
    clearTimeout(this._restartTimer);
    this._restarting = false;
    this._ready      = false;
    if (this._proc) {
      this._proc.stdin.end();
      setTimeout(() => {
        if (this._proc) this._proc.kill("SIGTERM");
      }, 500);
      this._proc = null;
    }
  }

  /** Send a JPEG Buffer to Python via stdin */
  sendFrame(jpegBuffer) {
    if (!this._ready || !this._proc) {
      // Queue while restarting (drop oldest)
      this._frameQueue.push(jpegBuffer);
      if (this._frameQueue.length > this._maxQueue) this._frameQueue.shift();
      return false;
    }

    try {
      // 4-byte big-endian length prefix
      const header = Buffer.alloc(4);
      header.writeUInt32BE(jpegBuffer.length, 0);
      this._proc.stdin.write(header);
      this._proc.stdin.write(jpegBuffer);
      return true;
    } catch (err) {
      console.error("[PythonBridge] sendFrame error:", err.message);
      return false;
    }
  }

  get ready() { return this._ready; }

  // ── Private ──────────────────────────────────────────────────────────────

  _handleStdout(chunk) {
    this._lineBuffer += chunk;
    const lines = this._lineBuffer.split("\n");
    this._lineBuffer = lines.pop(); // last partial line

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const msg = JSON.parse(trimmed);
        this._dispatch(msg);
      } catch {
        // Non-JSON output – log and ignore
        console.log("[Python stdout]", trimmed);
      }
    }
  }

  _dispatch(msg) {
    switch (msg.type) {
      case "ready":
        console.log(`[PythonBridge] Python ready (backend=${msg.backend})`);
        this._ready = true;
        this.emit("ready", msg);
        // Flush queued frames
        while (this._frameQueue.length) {
          this.sendFrame(this._frameQueue.shift());
        }
        break;

      case "detection":
        this.emit("detection", msg);
        break;

      case "error":
        console.warn("[Python error]", msg.error);
        this.emit("python_error", msg.error);
        break;

      case "fatal":
        console.error("[Python FATAL]", msg.error);
        this.emit("fatal", msg.error);
        break;

      default:
        this.emit("message", msg);
    }
  }

  _scheduleRestart(delayMs = 3000) {
    if (this._restarting) return;
    this._restarting = true;
    console.log(`[PythonBridge] Restarting in ${delayMs}ms…`);
    this._restartTimer = setTimeout(() => {
      this._restarting = false;
      this.start();
    }, delayMs);
  }
}

// Singleton
const bridge = new PythonBridge();
module.exports = bridge;
