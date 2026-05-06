/**
 * StatusBar.jsx — Top header with system status and session controls
 */
import useMoodStore    from "../context/useMoodStore";
import { getSocket }   from "../hooks/useSocket";

export default function StatusBar() {
  const connected     = useMoodStore((s) => s.connected);
  const pythonReady   = useMoodStore((s) => s.pythonReady);
  const sessionActive = useMoodStore((s) => s.sessionActive);

  function startSession() {
    getSocket()?.emit("session:start", {}, (res) => {
      if (!res?.ok) console.warn("session:start failed", res);
    });
  }

  function stopSession() {
    getSocket()?.emit("session:stop");
  }

  const status = !connected ? "OFFLINE" : !pythonReady ? "CONNECTING" : "ONLINE";
  const statusColors = { ONLINE: "var(--accent-green)", CONNECTING: "var(--accent-amber)", OFFLINE: "var(--accent-red)" };

  return (
    <header style={styles.bar}>
      {/* Brand */}
      <div style={styles.brand}>
        <div style={styles.brandIcon}>
          <span style={{ fontSize: 18 }}>🧠</span>
        </div>
        <div>
          <h1 style={styles.brandName}>MOODLIFT</h1>
          <p style={styles.brandTagline}>AI Emotion Intelligence</p>
        </div>
      </div>

      {/* Status indicators */}
      <div style={styles.indicators}>
        <Indicator label="WEBSOCKET" ok={connected} />
        <Indicator label="PYTHON ENGINE" ok={pythonReady} />
        <Indicator label="DETECTION" ok={sessionActive} />
      </div>

      {/* Controls */}
      <div style={styles.controls}>
        {/* Status badge */}
        <div style={{ ...styles.statusBadge, borderColor: statusColors[status], color: statusColors[status] }}>
          <div
            style={{
              width: 6, height: 6, borderRadius: "50%",
              background: statusColors[status],
              animation: status === "ONLINE" ? "blink-dot 1.8s ease-in-out infinite" : "none",
              boxShadow: status === "ONLINE" ? `0 0 6px ${statusColors[status]}` : "none",
            }}
          />
          {status}
        </div>

        {/* Start / Stop */}
        {sessionActive ? (
          <button className="btn-neon danger" onClick={stopSession}>
            ⏹ STOP
          </button>
        ) : (
          <button
            className="btn-neon"
            onClick={startSession}
            disabled={!connected}
            style={{ opacity: connected ? 1 : 0.4 }}
          >
            ▶ START SESSION
          </button>
        )}
      </div>
    </header>
  );
}

function Indicator({ label, ok }) {
  return (
    <div style={styles.indicator}>
      <div className={`status-dot${ok ? "" : " offline"}`} />
      <span style={styles.indicatorLabel}>{label}</span>
    </div>
  );
}

const styles = {
  bar: {
    display: "flex",
    alignItems: "center",
    gap: 24,
    padding: "14px 24px",
    borderBottom: "1px solid var(--border-dim)",
    background: "rgba(5,7,15,0.9)",
    backdropFilter: "blur(20px)",
    position: "sticky",
    top: 0,
    zIndex: 100,
    flexWrap: "wrap",
  },
  brand: { display: "flex", alignItems: "center", gap: 12 },
  brandIcon: {
    width: 38, height: 38,
    borderRadius: 10,
    background: "linear-gradient(135deg, rgba(0,245,255,0.15), rgba(168,85,247,0.15))",
    border: "1px solid rgba(0,245,255,0.2)",
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  brandName: {
    fontFamily: "var(--font-display)",
    fontSize: 16,
    fontWeight: 900,
    letterSpacing: "0.12em",
    background: "linear-gradient(90deg, var(--accent-cyan), var(--accent-purple))",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  brandTagline: { fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", letterSpacing: "0.1em", marginTop: 1 },

  indicators: { display: "flex", gap: 16, flex: 1, justifyContent: "center", flexWrap: "wrap" },
  indicator:  { display: "flex", alignItems: "center", gap: 6 },
  indicatorLabel: { fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", color: "var(--text-muted)" },

  controls: { display: "flex", alignItems: "center", gap: 12 },
  statusBadge: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "4px 10px",
    border: "1px solid",
    borderRadius: 99,
    fontFamily: "var(--font-mono)",
    fontSize: 10,
    letterSpacing: "0.1em",
  },
};
