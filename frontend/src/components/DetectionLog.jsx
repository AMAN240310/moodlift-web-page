/**
 * DetectionLog.jsx — Scrollable real-time detection event log
 */
import { useEffect, useRef } from "react";
import useMoodStore, { EMOTION_COLORS, EMOTION_EMOJIS } from "../context/useMoodStore";

export default function DetectionLog() {
  const history = useMoodStore((s) => s.moodHistory);
  const endRef  = useRef(null);

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.length]);

  // Show last 30
  const visible = history.slice(-30);

  return (
    <div style={styles.card} className="glass">
      <p style={styles.title}>DETECTION LOG</p>
      <div style={styles.scroll}>
        {visible.length === 0 ? (
          <p style={styles.empty}>No detections yet…</p>
        ) : (
          visible.map((entry, i) => {
            const color = EMOTION_COLORS[entry.emotion] || "var(--text-secondary)";
            const time  = new Date(entry.timestamp).toLocaleTimeString("en-US", {
              hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
            });
            return (
              <div key={i} style={styles.row}>
                <span style={styles.time}>{time}</span>
                <span style={styles.emoji}>{EMOTION_EMOJIS[entry.emotion] || "😐"}</span>
                <span style={{ ...styles.emotion, color }}>{entry.emotion}</span>
                {entry.scores[entry.emotion] !== undefined && (
                  <span style={styles.conf}>{Math.round(entry.scores[entry.emotion])}%</span>
                )}
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

const styles = {
  card: { padding: "18px 16px" },
  title: { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--text-muted)", marginBottom: 12 },
  scroll: {
    maxHeight: 180,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 5,
  },
  empty: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", textAlign: "center", padding: "20px 0" },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "4px 6px",
    borderRadius: 6,
    background: "rgba(255,255,255,0.02)",
    animation: "fadeSlideUp 0.2s ease both",
  },
  time:    { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", minWidth: 60 },
  emoji:   { fontSize: 13, width: 18, textAlign: "center" },
  emotion: { flex: 1, fontFamily: "var(--font-body)", fontSize: 12, textTransform: "capitalize", fontWeight: 500 },
  conf:    { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" },
};
