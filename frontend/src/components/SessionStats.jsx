/**
 * SessionStats.jsx — Session analytics: duration, frame count, mood breakdown
 */
import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import useMoodStore, { EMOTION_COLORS, EMOTION_EMOJIS } from "../context/useMoodStore";

function useTicker(active, startMs) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active || !startMs) { setElapsed(0); return; }
    const id = setInterval(() => setElapsed(Date.now() - startMs), 1000);
    return () => clearInterval(id);
  }, [active, startMs]);
  return elapsed;
}

function fmt(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, emotion }) => {
  const RADIAN = Math.PI / 180;
  const r  = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x  = cx + r * Math.cos(-midAngle * RADIAN);
  const y  = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 12 }}>
      {EMOTION_EMOJIS[emotion] || ""}
    </text>
  );
};

export default function SessionStats() {
  const sessionActive = useMoodStore((s) => s.sessionActive);
  const sessionStart  = useMoodStore((s) => s.sessionStart);
  const detections    = useMoodStore((s) => s.detectionCount);
  const frames        = useMoodStore((s) => s.frameCount);
  const faceCount     = useMoodStore((s) => s.faceCount);
  const getStats      = useMoodStore((s) => s.getEmotionStats);

  const elapsed = useTicker(sessionActive, sessionStart);
  const stats   = getStats(100);

  const pieData = stats.map((s) => ({
    name:    s.emotion,
    value:   s.pct,
    emotion: s.emotion,
    color:   EMOTION_COLORS[s.emotion] || "#888",
  }));

  return (
    <div style={styles.card} className="glass">
      <p style={styles.title}>SESSION ANALYTICS</p>

      {/* Stat counters */}
      <div style={styles.statsGrid}>
        <StatBox label="DURATION"   value={sessionActive ? fmt(elapsed) : "—"} accent="cyan"   />
        <StatBox label="DETECTIONS" value={detections}                          accent="purple" />
        <StatBox label="FRAMES"     value={frames}                              accent="green"  />
        <StatBox label="FACES NOW"  value={faceCount}                           accent="amber"  />
      </div>

      {/* Mood donut */}
      {pieData.length > 0 && (
        <>
          <div style={styles.divider} />
          <p style={{ ...styles.title, marginBottom: 8 }}>MOOD BREAKDOWN</p>
          <ResponsiveContainer width="100%" height={120}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={52}
                paddingAngle={2}
                dataKey="value"
                labelLine={false}
                label={<CustomPieLabel />}
              >
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} opacity={0.85} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v, n) => [`${v}%`, n]}
                contentStyle={{
                  background: "rgba(5,7,15,0.95)",
                  border: "1px solid rgba(0,245,255,0.2)",
                  borderRadius: 8,
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div style={styles.legend}>
            {stats.slice(0, 5).map((s) => (
              <div key={s.emotion} style={styles.legendItem}>
                <span style={{ ...styles.dot, background: EMOTION_COLORS[s.emotion] }} />
                <span style={styles.legendLabel}>{s.emotion}</span>
                <span style={styles.legendPct}>{s.pct}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatBox({ label, value, accent }) {
  const colorMap = {
    cyan:   "var(--accent-cyan)",
    purple: "var(--accent-purple)",
    green:  "var(--accent-green)",
    amber:  "var(--accent-amber)",
  };
  return (
    <div style={styles.statBox}>
      <p style={{ ...styles.statValue, color: colorMap[accent] }}>{value}</p>
      <p style={styles.statLabel}>{label}</p>
    </div>
  );
}

const styles = {
  card: { padding: "18px 16px" },
  title: { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--text-muted)", marginBottom: 14 },
  statsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  statBox: {
    background: "rgba(0,0,0,0.3)",
    borderRadius: 10,
    padding: "10px 12px",
    border: "1px solid rgba(255,255,255,0.04)",
  },
  statValue: {
    fontFamily: "var(--font-display)",
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: "0.04em",
    marginBottom: 2,
  },
  statLabel: {
    fontFamily: "var(--font-mono)",
    fontSize: 9,
    letterSpacing: "0.12em",
    color: "var(--text-muted)",
  },
  divider: { height: 1, background: "var(--border-dim)", margin: "16px 0 14px" },
  legend: { display: "flex", flexDirection: "column", gap: 5, marginTop: 6 },
  legendItem: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  legendLabel: { flex: 1, fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-secondary)", textTransform: "capitalize" },
  legendPct: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" },
};
