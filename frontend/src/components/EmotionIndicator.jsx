/**
 * EmotionIndicator.jsx — Floating emotion badge with animated pulse ring
 */
import useMoodStore, { EMOTION_COLORS, EMOTION_EMOJIS } from "../context/useMoodStore";

export default function EmotionIndicator() {
  const emotion  = useMoodStore((s) => s.currentEmotion);
  const feedback = useMoodStore((s) => s.currentFeedback);
  const noFace   = useMoodStore((s) => s.noFace);
  const sessionActive = useMoodStore((s) => s.sessionActive);

  const color = emotion ? EMOTION_COLORS[emotion] || "var(--accent-cyan)" : "var(--accent-cyan)";
  const emoji = emotion ? EMOTION_EMOJIS[emotion] || "😐" : "—";

  if (!sessionActive) {
    return (
      <div style={styles.card} className="glass">
        <p style={{ ...styles.label, color: "var(--text-muted)" }}>EMOTION ENGINE</p>
        <p style={{ ...styles.emotionLabel, color: "var(--text-muted)", fontSize: 13 }}>
          Start session to begin detection
        </p>
      </div>
    );
  }

  return (
    <div style={styles.card} className="glass fade-in">
      {/* Pulse ring */}
      {emotion && (
        <div
          style={{
            ...styles.pulseRing,
            borderColor: color,
            boxShadow: `0 0 24px ${color}55`,
            animation: "pulse-ring 2s ease-in-out infinite",
          }}
        />
      )}

      {/* Emoji + label */}
      <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
        <div style={styles.emojiWrap}>
          <span style={styles.emoji}>{emoji}</span>
        </div>

        <p style={styles.label}>DETECTED MOOD</p>
        <p
          style={{
            ...styles.emotionLabel,
            color,
            textShadow: emotion ? `0 0 16px ${color}88` : "none",
          }}
        >
          {emotion ? emotion.toUpperCase() : (noFace ? "NO FACE" : "DETECTING…")}
        </p>
      </div>

      {/* Feedback message */}
      {feedback && (
        <div style={styles.feedbackBox}>
          <p style={styles.feedbackText}>"{feedback}"</p>
        </div>
      )}
    </div>
  );
}

const styles = {
  card: {
    position: "relative",
    padding: "24px 20px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
  },
  pulseRing: {
    position: "absolute",
    inset: 0,
    borderRadius: "var(--radius-lg)",
    border: "1.5px solid",
    pointerEvents: "none",
    zIndex: 1,
  },
  emojiWrap: {
    width: 64,
    height: 64,
    borderRadius: "50%",
    background: "rgba(0,0,0,0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 8px",
  },
  emoji: {
    fontSize: 36,
    lineHeight: 1,
    filter: "drop-shadow(0 0 8px rgba(255,255,255,0.3))",
    animation: "float 3s ease-in-out infinite",
  },
  label: {
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    letterSpacing: "0.15em",
    color: "var(--text-muted)",
    marginBottom: 4,
  },
  emotionLabel: {
    fontFamily: "var(--font-display)",
    fontSize: 20,
    fontWeight: 700,
    letterSpacing: "0.06em",
    transition: "color 0.5s ease",
  },
  feedbackBox: {
    background: "rgba(0,0,0,0.3)",
    borderRadius: 10,
    padding: "10px 14px",
    borderLeft: "2px solid rgba(0,245,255,0.3)",
    width: "100%",
  },
  feedbackText: {
    fontFamily: "var(--font-body)",
    fontSize: 12,
    color: "var(--text-secondary)",
    lineHeight: 1.5,
    fontStyle: "italic",
  },
};
