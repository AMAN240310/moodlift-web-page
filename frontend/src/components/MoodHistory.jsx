/**
 * MoodHistory.jsx — Timeline area chart of mood over session using Recharts
 */
import { useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import useMoodStore, { EMOTION_COLORS } from "../context/useMoodStore";

// Encode emotions as numeric values for charting
const EMOTION_VALUES = {
  happy: 7, surprise: 6, neutral: 5, fear: 4, disgust: 3, sad: 2, angry: 1,
};

function formatTime(tsMs) {
  const d = new Date(tsMs);
  return `${d.getMinutes().toString().padStart(2,"0")}:${d.getSeconds().toString().padStart(2,"0")}`;
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  const color = EMOTION_COLORS[d.emotion] || "#00f5ff";
  return (
    <div style={{
      background: "rgba(5,7,15,0.95)",
      border: `1px solid ${color}44`,
      borderRadius: 8,
      padding: "8px 12px",
      fontFamily: "var(--font-mono)",
      fontSize: 11,
    }}>
      <p style={{ color, marginBottom: 2 }}>{d.emotion?.toUpperCase()}</p>
      <p style={{ color: "var(--text-muted)" }}>{formatTime(d.ts)}</p>
    </div>
  );
};

export default function MoodHistory() {
  const history = useMoodStore((s) => s.moodHistory);

  const chartData = useMemo(() => {
    // Sample last 60 entries max
    const sampled = history.slice(-60);
    return sampled.map((e) => ({
      ts:      e.timestamp,
      value:   EMOTION_VALUES[e.emotion] ?? 4,
      emotion: e.emotion,
    }));
  }, [history]);

  const emotion = useMoodStore((s) => s.currentEmotion);
  const color   = EMOTION_COLORS[emotion] || "var(--accent-cyan)";

  return (
    <div style={styles.card} className="glass">
      <div style={styles.header}>
        <p style={styles.title}>MOOD TIMELINE</p>
        <span style={styles.count}>{history.length} readings</span>
      </div>

      {chartData.length < 2 ? (
        <div style={styles.empty}>
          <p style={styles.emptyText}>Collecting data…</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={chartData} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={color} stopOpacity={0.4} />
                <stop offset="95%" stopColor={color} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="ts"
              tickFormatter={formatTime}
              tick={{ fontFamily: "var(--font-mono)", fontSize: 9, fill: "var(--text-muted)" }}
              interval="preserveStartEnd"
              axisLine={{ stroke: "rgba(255,255,255,0.05)" }}
              tickLine={false}
            />
            <YAxis
              domain={[1, 7]}
              ticks={[1, 2, 3, 4, 5, 6, 7]}
              tickFormatter={(v) => {
                const map = { 7:"😊", 6:"😲", 5:"😐", 4:"😨", 3:"🤢", 2:"😢", 1:"😠" };
                return map[v] || "";
              }}
              tick={{ fontFamily: "var(--font-mono)", fontSize: 11, fill: "var(--text-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill="url(#moodGrad)"
              dot={false}
              activeDot={{ r: 4, fill: color, stroke: "var(--bg-void)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

const styles = {
  card: { padding: "18px 16px 14px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--text-muted)" },
  count: { fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" },
  empty: { height: 120, display: "flex", alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" },
};
