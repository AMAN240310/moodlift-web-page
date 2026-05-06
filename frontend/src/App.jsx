/**
 * App.jsx — Root layout: header + left camera column + right analytics panel
 */
import { useSocket }       from "./hooks/useSocket";
import StatusBar           from "./components/StatusBar";
import CameraFeed          from "./components/CameraFeed";
import EmotionIndicator    from "./components/EmotionIndicator";
import ConfidenceMeters    from "./components/ConfidenceMeters";
import MoodHistory         from "./components/MoodHistory";
import SessionStats        from "./components/SessionStats";
import DetectionLog        from "./components/DetectionLog";

export default function App() {
  // Initialise socket connection (runs once)
  useSocket();

  return (
    <div style={styles.root}>
      {/* Top header */}
      <StatusBar />

      {/* Main content */}
      <main style={styles.main}>
        {/* ── Left column: camera + emotion indicator ── */}
        <section style={styles.leftCol}>
          <CameraFeed />
          <EmotionIndicator />
          <MoodHistory />
        </section>

        {/* ── Right column: analytics panels ── */}
        <aside style={styles.rightCol}>
          <ConfidenceMeters />
          <SessionStats />
          <DetectionLog />
        </aside>
      </main>

      {/* Ambient grid background */}
      <div style={styles.gridBg} aria-hidden />
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    overflow: "hidden",
  },
  main: {
    flex: 1,
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)",
    gap: 20,
    padding: "20px 24px 24px",
    maxWidth: 1400,
    margin: "0 auto",
    width: "100%",
    alignItems: "start",

    // Responsive
    "@media (max-width: 900px)": {
      gridTemplateColumns: "1fr",
    },
  },
  leftCol: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  rightCol: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    position: "sticky",
    top: 80,
  },
  gridBg: {
    position: "fixed",
    inset: 0,
    backgroundImage: `
      linear-gradient(rgba(0,245,255,0.02) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,245,255,0.02) 1px, transparent 1px)
    `,
    backgroundSize: "60px 60px",
    pointerEvents: "none",
    zIndex: -1,
  },
};
