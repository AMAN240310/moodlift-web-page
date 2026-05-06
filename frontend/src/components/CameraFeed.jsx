/**
 * CameraFeed.jsx
 *
 * Displays the live webcam video, captures frames at ~5fps,
 * and sends them as JPEG buffers via Socket.IO.
 */
import { useRef, useEffect, useState, useCallback } from "react";
import useMoodStore    from "../context/useMoodStore";
import { getSocket }   from "../hooks/useSocket";

const CAPTURE_FPS   = 5;
const CAPTURE_INTERVAL = 1000 / CAPTURE_FPS;
const JPEG_QUALITY  = 0.75;

export default function CameraFeed() {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const intervalRef = useRef(null);
  const streamRef   = useRef(null);

  const [camError, setCamError]   = useState(null);
  const [camReady, setCamReady]   = useState(false);
  const [mirrored, setMirrored]   = useState(true);

  const sessionActive = useMoodStore((s) => s.sessionActive);
  const currentEmotion= useMoodStore((s) => s.currentEmotion);
  const noFace        = useMoodStore((s) => s.noFace);
  const addFrame      = useMoodStore((s) => s.addFrameCount);

  // ── Start webcam ─────────────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    async function startCam() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (!mounted) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            setCamReady(true);
          };
        }
      } catch (err) {
        if (!mounted) return;
        setCamError(err.name === "NotAllowedError"
          ? "Camera permission denied. Please allow camera access and reload."
          : `Camera error: ${err.message}`
        );
      }
    }

    startCam();
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  // ── Frame capture loop ───────────────────────────────────────────────────
  const captureFrame = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const ctx = canvas.getContext("2d");
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;

    // Mirror the canvas if needed (display only; detection works on un-mirrored)
    ctx.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        blob.arrayBuffer().then((buf) => {
          getSocket()?.emit("frame", new Uint8Array(buf));
          addFrame();
        });
      },
      "image/jpeg",
      JPEG_QUALITY
    );
  }, [addFrame]);

  useEffect(() => {
    if (sessionActive && camReady) {
      intervalRef.current = setInterval(captureFrame, CAPTURE_INTERVAL);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [sessionActive, camReady, captureFrame]);

  // Emotion border color
  const emotionColorMap = {
    happy:    "#00ff87",
    sad:      "#4488ff",
    angry:    "#ff3d5a",
    fear:     "#ff8c00",
    neutral:  "#8b99c4",
    surprise: "#00f5ff",
    disgust:  "#a855f7",
  };
  const borderColor = currentEmotion
    ? (emotionColorMap[currentEmotion] || "var(--accent-cyan)")
    : "rgba(0,245,255,0.2)";

  return (
    <div style={styles.wrapper}>
      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Camera viewport */}
      <div
        style={{
          ...styles.viewport,
          borderColor,
          boxShadow: sessionActive && currentEmotion
            ? `0 0 40px ${borderColor}44, 0 0 80px ${borderColor}22, inset 0 0 40px ${borderColor}08`
            : "0 0 40px rgba(0,245,255,0.06), inset 0 0 40px rgba(0,245,255,0.02)",
          transition: "border-color 0.6s ease, box-shadow 0.6s ease",
        }}
      >
        {camError ? (
          <div style={styles.errorOverlay}>
            <span style={{ fontSize: 40 }}>📷</span>
            <p style={styles.errorText}>{camError}</p>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              muted
              playsInline
              style={{
                ...styles.video,
                transform: mirrored ? "scaleX(-1)" : "none",
                opacity: camReady ? 1 : 0,
                transition: "opacity 0.5s ease",
              }}
            />

            {/* Scan line effect */}
            {sessionActive && (
              <div style={styles.scanline} />
            )}

            {/* Corner brackets */}
            <CornerBrackets color={borderColor} />

            {/* No face indicator */}
            {sessionActive && noFace && (
              <div style={styles.noFaceBadge}>
                <span style={{ fontSize: 12 }}>◉</span> NO FACE DETECTED
              </div>
            )}

            {/* Loading state */}
            {!camReady && !camError && (
              <div style={styles.loadingOverlay}>
                <div style={styles.loadingRing} />
                <p style={styles.loadingText}>INITIALISING CAMERA</p>
              </div>
            )}

            {/* Mirror toggle */}
            <button
              onClick={() => setMirrored(m => !m)}
              style={styles.mirrorBtn}
              title="Toggle mirror"
            >⇄</button>
          </>
        )}
      </div>
    </div>
  );
}

function CornerBrackets({ color }) {
  const s = {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: color,
    borderStyle: "solid",
    borderWidth: 0,
    transition: "border-color 0.6s ease",
    pointerEvents: "none",
  };
  return (
    <>
      <div style={{ ...s, top: 10, left: 10,  borderTopWidth: 2, borderLeftWidth: 2 }} />
      <div style={{ ...s, top: 10, right: 10, borderTopWidth: 2, borderRightWidth: 2 }} />
      <div style={{ ...s, bottom: 10, left: 10,  borderBottomWidth: 2, borderLeftWidth: 2 }} />
      <div style={{ ...s, bottom: 10, right: 10, borderBottomWidth: 2, borderRightWidth: 2 }} />
    </>
  );
}

const styles = {
  wrapper: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 16,
  },
  viewport: {
    position: "relative",
    width: "100%",
    aspectRatio: "4/3",
    maxHeight: "calc(100vh - 240px)",
    borderRadius: 20,
    border: "1.5px solid rgba(0,245,255,0.2)",
    overflow: "hidden",
    background: "#060810",
  },
  video: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
  scanline: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    background: "linear-gradient(90deg, transparent, rgba(0,245,255,0.4), transparent)",
    animation: "scanline 3s linear infinite",
    pointerEvents: "none",
    zIndex: 2,
  },
  noFaceBadge: {
    position: "absolute",
    top: 16,
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(8,12,24,0.85)",
    border: "1px solid rgba(255,184,0,0.4)",
    color: "#ffb800",
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.1em",
    padding: "4px 12px",
    borderRadius: 99,
    display: "flex",
    alignItems: "center",
    gap: 6,
    zIndex: 5,
  },
  loadingOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    background: "rgba(5,7,15,0.9)",
    zIndex: 4,
  },
  loadingRing: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    border: "2px solid transparent",
    borderTopColor: "var(--accent-cyan)",
    borderLeftColor: "rgba(0,245,255,0.3)",
    animation: "spin-slow 1s linear infinite",
  },
  loadingText: {
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    letterSpacing: "0.15em",
    color: "var(--text-muted)",
  },
  errorOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    background: "rgba(5,7,15,0.95)",
    zIndex: 4,
  },
  errorText: {
    color: "var(--accent-red)",
    fontFamily: "var(--font-mono)",
    fontSize: 13,
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 1.6,
  },
  mirrorBtn: {
    position: "absolute",
    bottom: 12,
    right: 12,
    background: "rgba(8,12,24,0.8)",
    border: "1px solid rgba(0,245,255,0.2)",
    color: "var(--text-secondary)",
    width: 32,
    height: 32,
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 6,
    transition: "all 0.2s",
  },
};
