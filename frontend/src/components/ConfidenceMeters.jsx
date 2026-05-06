/**
 * ConfidenceMeters.jsx — Real-time confidence score bars for each emotion
 */
import useMoodStore, { EMOTION_COLORS, EMOTION_EMOJIS } from "../context/useMoodStore";

const ALL_EMOTIONS = ["happy", "sad", "angry", "fear", "neutral", "surprise", "disgust"];

export default function ConfidenceMeters() {
  const scores  = useMoodStore((s) => s.currentScores);
  const current = useMoodStore((s) => s.currentEmotion);
  const session = useMoodStore((s) => s.sessionActive);

  return (
    <div style={styles.card} className="glass">
      <p style={styles.title}>CONFIDENCE SCORES</p>

      <div style={styles.list}>
        {ALL_EMOTIONS.map((emotion) => {
          const value = scores[emotion] ?? (session ? 0 : null);
          const color = EMOTION_COLORS[emotion];
          const isTop = emotion === current;

          return (
            <div key={emotion} style={styles.row}>
              <div style={styles.labelRow}>
                <span style={styles.emoji}>{EMOTION_EMOJIS[emotion]}</span>
                <span
                  style={{
                    ...styles.emotionName,
                    color: isTop ? color : "var(--text-secondary)",
                    fontWeight: isTop ? 600 : 400,
                  }}
                >
                  {emotion}
                </span>
                <span
                  style={{
                    ...styles.pct,
                    color: isTop ? color : "var(--text-muted)",
                  }}
                >
                  {value !== null ? `${Math.round(value)}%` : "—"}
                </span>
              </div>

              <div className="conf-bar-track">
                <div
                  className="conf-bar-fill"
                  style={{
                    width:      `${value ?? 0}%`,
                    background: isTop
                      ? `linear-gradient(90deg, ${color}88, ${color})`
                      : `linear-gradient(90deg, ${color}33, ${color}55)`,
                    boxShadow: isTop ? `0 0 8px ${color}66` : "none",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  card: {
    padding: "20px 18px",
  },
  title: {
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    letterSpacing: "0.15em",
    color: "var(--text-muted)",
    marginBottom: 16,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 5,
  },
  labelRow: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  emoji: {
    fontSize: 14,
    width: 18,
    textAlign: "center",
  },
  emotionName: {
    flex: 1,
    fontFamily: "var(--font-body)",
    fontSize: 12,
    textTransform: "capitalize",
    transition: "color 0.4s, font-weight 0.4s",
  },
  pct: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    minWidth: 32,
    textAlign: "right",
    transition: "color 0.4s",
  },
};
