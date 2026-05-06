"""
web_bridge.py — Integration layer for MoodLift web stack.

Reads JPEG frames from stdin (length-prefixed: 4-byte big-endian uint32 + JPEG bytes),
runs emotion detection using the existing emotion_detector + feedback_engine modules,
and writes JSON results to stdout (one line per frame).

This file is the ONLY new Python file. All core logic lives in the original modules.

Node backend spawns this process and communicates via stdin/stdout pipes.
"""

from __future__ import annotations

import json
import os
import struct
import sys
import time
import traceback
from typing import Optional

import cv2
import numpy as np

# ─── Load original modules (unchanged) ──────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))

try:
    from emotion_detector import EmotionDetector
    from feedback_engine import FeedbackEngine, normalize_emotion
    MODULES_OK = True
except ImportError as e:
    MODULES_OK = False
    _import_error = str(e)

# ─── Optional Haar face detector ────────────────────────────────────────────
def _build_haar() -> Optional[cv2.CascadeClassifier]:
    path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
    clf = cv2.CascadeClassifier(path)
    return clf if not clf.empty() else None

# ─── Face detection helpers ──────────────────────────────────────────────────
def detect_faces_haar(gray: np.ndarray, haar: cv2.CascadeClassifier):
    faces = haar.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(40, 40))
    # return list of (top, right, bottom, left)
    if len(faces) == 0:
        return []
    return [(y, x + w, y + h, x) for (x, y, w, h) in faces]


def detect_faces_fr(rgb: np.ndarray):
    try:
        import face_recognition  # type: ignore
        return face_recognition.face_locations(rgb, model="hog")
    except Exception:
        return []


# ─── Emotion confidence simulation ──────────────────────────────────────────
# DeepFace returns confidence; FER also returns scores. We expose them when available.
def get_emotion_with_scores(detector: EmotionDetector, face_bgr: np.ndarray):
    """
    Returns (dominant_emotion: str, scores: dict[str, float])
    Scores are normalised to 0-100.
    Falls back gracefully if confidence data unavailable.
    """
    if face_bgr is None or face_bgr.shape[0] < 10 or face_bgr.shape[1] < 10:
        return "neutral", {}

    # ── DeepFace path ────────────────────────────────────────────────────────
    if detector._deepface is not None:
        face_rgb = cv2.cvtColor(face_bgr, cv2.COLOR_BGR2RGB)
        try:
            result = detector._deepface.analyze(
                face_rgb,
                actions=["emotion"],
                enforce_detection=False,
                silent=True,
            )
            if isinstance(result, list) and result:
                r = result[0]
            elif isinstance(result, dict):
                r = result
            else:
                r = {}
            dom = (r.get("dominant_emotion") or "neutral").strip().lower()
            raw_scores = r.get("emotion", {})
            # normalise so they sum to 100
            total = sum(raw_scores.values()) or 1
            scores = {k.lower(): round(v / total * 100, 1) for k, v in raw_scores.items()}
            return dom, scores
        except Exception:
            pass

    # ── FER path ─────────────────────────────────────────────────────────────
    if detector._fer is not None:
        face_rgb = cv2.cvtColor(face_bgr, cv2.COLOR_BGR2RGB)
        try:
            emotions = detector._fer.detect_emotions(face_rgb)
            if emotions:
                raw_scores = emotions[0].get("emotions", {})
                total = sum(raw_scores.values()) or 1
                scores = {k.lower(): round(v / total * 100, 1) for k, v in raw_scores.items()}
                dom = max(scores, key=scores.get) if scores else "neutral"
                return dom, scores
        except Exception:
            pass

    return "neutral", {}


# ─── Main bridge loop ────────────────────────────────────────────────────────
def main():
    if not MODULES_OK:
        err = {"type": "fatal", "error": f"Import failed: {_import_error}"}
        sys.stdout.write(json.dumps(err) + "\n")
        sys.stdout.flush()
        sys.exit(1)

    # Parse simple args from environment (set by Node backend)
    backend   = os.environ.get("MOODLIFT_BACKEND", "auto")
    use_haar  = os.environ.get("MOODLIFT_DETECTOR", "auto") == "haar"
    rotate_s  = float(os.environ.get("MOODLIFT_ROTATE_S", "5.0"))

    try:
        detector = EmotionDetector(backend=backend)
    except Exception as exc:
        err = {"type": "fatal", "error": f"EmotionDetector init failed: {exc}"}
        sys.stdout.write(json.dumps(err) + "\n")
        sys.stdout.flush()
        sys.exit(1)

    feedback  = FeedbackEngine(rotate_every_s=rotate_s)
    haar      = _build_haar() if use_haar else None

    # Signal ready
    ready = {"type": "ready", "backend": backend, "detector": "haar" if use_haar else "auto"}
    sys.stdout.write(json.dumps(ready) + "\n")
    sys.stdout.flush()

    stdin_bin = sys.stdin.buffer
    frame_count = 0

    while True:
        # ── Read 4-byte length prefix ────────────────────────────────────────
        header = stdin_bin.read(4)
        if len(header) < 4:
            break  # stdin closed → Node shut down

        frame_len = struct.unpack(">I", header)[0]
        if frame_len == 0:
            continue

        # ── Read JPEG bytes ──────────────────────────────────────────────────
        jpeg_bytes = b""
        remaining  = frame_len
        while remaining > 0:
            chunk = stdin_bin.read(remaining)
            if not chunk:
                break
            jpeg_bytes += chunk
            remaining  -= len(chunk)

        if len(jpeg_bytes) < frame_len:
            break  # unexpected EOF

        # ── Decode JPEG → BGR frame ──────────────────────────────────────────
        try:
            arr   = np.frombuffer(jpeg_bytes, dtype=np.uint8)
            frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if frame is None:
                raise ValueError("imdecode returned None")
        except Exception as exc:
            _emit({"type": "error", "error": f"Frame decode failed: {exc}"})
            continue

        frame_count += 1
        now    = time.time()
        h, w   = frame.shape[:2]
        scale  = 0.5
        small  = cv2.resize(frame, (0, 0), fx=scale, fy=scale)
        rgb_sm = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)

        # ── Detect faces ─────────────────────────────────────────────────────
        if use_haar and haar is not None:
            gray   = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            locs   = detect_faces_haar(gray, haar)
        else:
            locs   = detect_faces_fr(rgb_sm)

        faces_out = []
        for i, (top, right, bottom, left) in enumerate(locs):
            # Scale back to full frame
            t = max(0, int(top    / scale))
            r = min(w, int(right  / scale))
            b = min(h, int(bottom / scale))
            l = max(0, int(left   / scale))

            face_bgr = frame[t:b, l:r]
            emotion, scores = get_emotion_with_scores(detector, face_bgr)
            emotion_n = normalize_emotion(emotion)

            msg = feedback.get_feedback(emotion_n, key=f"face-{i}", now=now)

            faces_out.append({
                "id":        i,
                "emotion":   emotion_n,
                "scores":    scores,
                "feedback":  msg,
                "box":       {"top": t, "right": r, "bottom": b, "left": l},
                "timestamp": now,
            })

        result = {
            "type":        "detection",
            "frame":       frame_count,
            "faces":       faces_out,
            "face_count":  len(faces_out),
            "timestamp":   now,
        }
        _emit(result)


def _emit(obj: dict):
    try:
        sys.stdout.write(json.dumps(obj) + "\n")
        sys.stdout.flush()
    except BrokenPipeError:
        sys.exit(0)
    except Exception:
        pass  # never crash on output errors


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
    except Exception:
        _emit({"type": "fatal", "error": traceback.format_exc()})
        sys.exit(1)
