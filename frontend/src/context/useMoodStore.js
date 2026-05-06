/**
 * useMoodStore.js — Zustand global state
 */
import { create } from "zustand";

export const EMOTION_COLORS = {
  happy:    "var(--emotion-happy)",
  sad:      "var(--emotion-sad)",
  angry:    "var(--emotion-angry)",
  fear:     "var(--emotion-fear)",
  neutral:  "var(--emotion-neutral)",
  surprise: "var(--emotion-surprise)",
  disgust:  "var(--emotion-disgust)",
};

export const EMOTION_EMOJIS = {
  happy:    "😊",
  sad:      "😢",
  angry:    "😠",
  fear:     "😨",
  neutral:  "😐",
  surprise: "😲",
  disgust:  "🤢",
};

const useMoodStore = create((set, get) => ({
  // ── Connection ───────────────────────────────────────────
  connected:   false,
  pythonReady: false,

  // ── Session ──────────────────────────────────────────────
  sessionActive:  false,
  sessionId:      null,
  sessionStart:   null,

  // ── Detection ────────────────────────────────────────────
  currentEmotion: null,
  currentScores:  {},
  currentFeedback: "",
  faceCount:      0,
  detectionCount: 0,
  frameCount:     0,
  lastDetectedAt: null,
  noFace:         false,

  // ── History (last 200 entries) ────────────────────────────
  moodHistory: [],

  // ── Actions ──────────────────────────────────────────────
  setConnected:   (v) => set({ connected: v }),
  setPythonReady: (v) => set({ pythonReady: v }),

  setSessionState: (s) => set({
    sessionActive: s.sessionActive,
    sessionId:     s.sessionId,
    sessionStart:  s.sessionStart,
    pythonReady:   s.pythonReady,
  }),

  startSession: (data) => set({
    sessionActive:  true,
    sessionId:      data.sessionId,
    sessionStart:   data.startedAt,
    moodHistory:    [],
    detectionCount: 0,
    frameCount:     0,
    currentEmotion: null,
    currentScores:  {},
    currentFeedback: "",
    noFace:         false,
  }),

  stopSession: () => set({
    sessionActive:  false,
    currentEmotion: null,
    noFace:         false,
  }),

  applyDetection: (data) => {
    const entry = {
      timestamp:  data.timestamp * 1000, // convert to ms
      emotion:    data.emotion,
      scores:     data.scores || {},
      feedback:   data.feedback || "",
      faceCount:  data.faceCount || 1,
    };
    const prev = get().moodHistory;
    const history = [...prev, entry].slice(-200);
    set({
      currentEmotion:  data.emotion,
      currentScores:   data.scores || {},
      currentFeedback: data.feedback || "",
      faceCount:       data.faceCount || 1,
      detectionCount:  data.detectionCount || get().detectionCount + 1,
      frameCount:      data.frameCount || get().frameCount,
      lastDetectedAt:  Date.now(),
      noFace:          false,
      moodHistory:     history,
    });
  },

  setNoFace: () => set({ noFace: true, faceCount: 0 }),

  addFrameCount: () => set((s) => ({ frameCount: s.frameCount + 1 })),

  // Computed: emotion breakdown for last N entries
  getEmotionStats(n = 50) {
    const hist = get().moodHistory.slice(-n);
    const counts = {};
    for (const e of hist) {
      counts[e.emotion] = (counts[e.emotion] || 0) + 1;
    }
    const total = hist.length || 1;
    return Object.entries(counts).map(([emotion, count]) => ({
      emotion,
      count,
      pct: Math.round((count / total) * 100),
    }));
  },
}));

export default useMoodStore;
