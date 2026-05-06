# 🧠 MoodLift AI — Full-Stack Emotion Detection Dashboard

> Real-time face emotion recognition web application powered by your existing Python mood engine.  
> Futuristic cyberpunk dashboard · WebRTC camera · Socket.IO live updates · Recharts analytics

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Folder Structure](#folder-structure)
4. [Quick Start](#quick-start)
5. [Detailed Setup](#detailed-setup)
   - [Python Environment](#python-environment)
   - [Backend (Node.js)](#backend-nodejs)
   - [Frontend (React + Vite)](#frontend-react--vite)
6. [Environment Variables](#environment-variables)
7. [Running Everything](#running-everything)
8. [API Documentation](#api-documentation)
9. [WebSocket Events](#websocket-events)
10. [Troubleshooting](#troubleshooting)
11. [Deployment](#deployment)

---

## Overview

MoodLift AI wraps your existing standalone Python emotion detection system into a full production-grade web application:

- **Browser captures** live webcam frames via WebRTC
- **Frames stream** to Node.js backend via Socket.IO
- **Node.js pipes** JPEG frames to the Python engine via stdin
- **Python** runs your existing `emotion_detector.py` + `feedback_engine.py` logic (unchanged)
- **Results stream back** via Socket.IO to the React dashboard
- **Dashboard** renders live emotion labels, confidence bars, mood history chart, session analytics

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  BROWSER (React + Vite :5173)                           │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ CameraFeed   │  │EmotionIndicat│  │ Analytics     │  │
│  │ (WebRTC)     │  │(Live badge)  │  │ (Recharts)    │  │
│  └──────┬───────┘  └──────────────┘  └───────────────┘  │
│         │  JPEG frames via Socket.IO                     │
└─────────┼───────────────────────────────────────────────┘
          │ WebSocket (ws://localhost:3001)
┌─────────▼───────────────────────────────────────────────┐
│  NODE.JS BACKEND (Express + Socket.IO :3001)            │
│  ┌─────────────────────────────────────────────────────┐ │
│  │  pythonBridge.js — spawns Python, manages I/O      │ │
│  │  moodSocket.js   — Socket.IO event routing         │ │
│  │  REST routes     — /api/health, /mood, /session    │ │
│  └─────────────┬───────────────────────────────────────┘ │
└────────────────┼────────────────────────────────────────┘
                 │ stdin (JPEG, length-prefixed)
                 │ stdout (JSON lines)
┌────────────────▼────────────────────────────────────────┐
│  PYTHON ENGINE (python-engine/)                         │
│  ┌────────────────────────────────────────────────────┐ │
│  │  web_bridge.py ← NEW integration shim             │ │
│  │  emotion_detector.py ← YOUR ORIGINAL FILE         │ │
│  │  feedback_engine.py  ← YOUR ORIGINAL FILE         │ │
│  │  face_recognizer.py  ← YOUR ORIGINAL FILE         │ │
│  │  mood_logger.py      ← YOUR ORIGINAL FILE         │ │
│  │  tts_speaker.py      ← YOUR ORIGINAL FILE         │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

**Key design principle:** Only `web_bridge.py` is new. All core emotion logic is preserved exactly.

---

## Folder Structure

```
moodlift-web/
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── CameraFeed.jsx       # Webcam capture + frame sending
│   │   │   ├── EmotionIndicator.jsx # Floating mood badge
│   │   │   ├── ConfidenceMeters.jsx # Per-emotion score bars
│   │   │   ├── MoodHistory.jsx      # Timeline area chart
│   │   │   ├── SessionStats.jsx     # Donut chart + stats
│   │   │   ├── DetectionLog.jsx     # Scrollable event log
│   │   │   └── StatusBar.jsx        # Header + session control
│   │   ├── context/
│   │   │   └── useMoodStore.js      # Zustand global state
│   │   ├── hooks/
│   │   │   └── useSocket.js         # Socket.IO connection hook
│   │   ├── App.jsx                  # Root layout
│   │   ├── main.jsx                 # React entry
│   │   └── index.css               # Global styles + CSS vars
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── backend/                    # Node.js + Express + Socket.IO
│   ├── src/
│   │   ├── services/
│   │   │   └── pythonBridge.js      # Python process manager
│   │   ├── socket/
│   │   │   └── moodSocket.js        # Socket.IO event handler
│   │   ├── routes/
│   │   │   ├── health.js            # GET /api/health
│   │   │   ├── mood.js              # GET /api/mood/*
│   │   │   └── session.js           # GET/POST /api/session/*
│   │   └── middleware/
│   │       └── errorHandler.js
│   ├── server.js                    # Express + Socket.IO server
│   ├── .env.example
│   └── package.json
│
├── python-engine/              # Python (your original files + bridge)
│   ├── web_bridge.py           ← NEW: stdin/stdout integration shim
│   ├── emotion_detector.py     ← YOUR ORIGINAL (copy from repo)
│   ├── feedback_engine.py      ← YOUR ORIGINAL (copy from repo)
│   ├── face_recognizer.py      ← YOUR ORIGINAL (copy from repo)
│   ├── mood_logger.py          ← YOUR ORIGINAL (copy from repo)
│   ├── tts_speaker.py          ← YOUR ORIGINAL (copy from repo)
│   ├── __init__.py             ← YOUR ORIGINAL (copy from repo)
│   └── requirements.txt
│
└── README.md
```

---

## Quick Start

### Prerequisites

- **Python 3.10+** with pip
- **Node.js 18+** with npm
- **Webcam** connected to your computer
- Your Python files cloned from: https://github.com/AMAN240310/Moodlift2

### 1. Copy your Python files

```bash
# From your cloned Moodlift2 repo, copy into python-engine/
cp path/to/Moodlift2/*.py moodlift-web/python-engine/
```

Or clone directly:

```bash
cd moodlift-web/python-engine
git clone https://github.com/AMAN240310/Moodlift2 tmp
cp tmp/*.py .
rm -rf tmp
```

### 2. Python environment

```bash
cd moodlift-web/python-engine

python -m venv .venv

# Windows:
.\.venv\Scripts\activate

# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Backend

```bash
cd moodlift-web/backend
npm install
cp .env.example .env
# Edit .env if needed (especially PYTHON_BIN)
```

### 4. Frontend

```bash
cd moodlift-web/frontend
npm install
```

### 5. Run (3 terminals)

**Terminal 1 — Backend:**
```bash
cd moodlift-web/backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd moodlift-web/frontend
npm run dev
```

**Open:** http://localhost:5173

Click **▶ START SESSION** and allow camera access.

---

## Detailed Setup

### Python Environment

#### Recommended: Virtual environment

```bash
cd python-engine
python -m venv .venv
source .venv/bin/activate   # or .\.venv\Scripts\activate on Windows
pip install -r requirements.txt
```

#### Verify installation

```bash
python -c "from emotion_detector import EmotionDetector; d = EmotionDetector(); print('OK:', d.available())"
```

#### PYTHON_BIN in .env

Point `PYTHON_BIN` to your venv python:

```env
# Linux/macOS
PYTHON_BIN=/absolute/path/to/python-engine/.venv/bin/python

# Windows
PYTHON_BIN=C:\Users\you\moodlift-web\python-engine\.venv\Scripts\python.exe
```

#### DeepFace vs FER

- **DeepFace** (preferred): More accurate, slower to load. Requires TensorFlow (~800MB first download).
- **FER** (fallback): Lighter, lower accuracy. Works without TensorFlow.

Set in `.env`:

```env
MOODLIFT_BACKEND=auto      # tries deepface first, falls back to fer
MOODLIFT_BACKEND=deepface  # force deepface
MOODLIFT_BACKEND=fer       # force fer (faster startup)
```

#### face_recognition (dlib)

`face_recognition` enables named face matching. It requires `dlib`.

**Windows:** dlib can be tricky. If install fails:
```bash
pip install cmake
pip install dlib
pip install face-recognition
```
Or skip it — detection works fine without it using Haar cascade.

Force Haar-only:
```env
MOODLIFT_DETECTOR=haar
```

### Backend (Node.js)

```bash
cd backend
npm install
cp .env.example .env
npm run dev    # nodemon with auto-restart
npm start      # production
```

The backend:
- Listens on port `3001`
- Spawns `web_bridge.py` on startup
- Restarts Python if it crashes (with 3s backoff)
- Accepts binary WebSocket frames from the frontend

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # build for production → dist/
npm run preview  # preview production build
```

Vite proxies `/api` and `/socket.io` to `localhost:3001` so no CORS issues in development.

---

## Environment Variables

### `backend/.env`

| Variable               | Default                | Description                                  |
|------------------------|------------------------|----------------------------------------------|
| `PORT`                 | `3001`                 | Backend HTTP/WS port                         |
| `NODE_ENV`             | `development`          | Node environment                             |
| `CORS_ORIGINS`         | `http://localhost:5173`| Comma-separated allowed frontend origins     |
| `PYTHON_BIN`           | `python`               | Python executable path                       |
| `PYTHON_ENGINE_DIR`    | `../python-engine`     | Path to python-engine directory              |
| `MOODLIFT_BACKEND`     | `auto`                 | Emotion backend: `auto`, `deepface`, `fer`   |
| `MOODLIFT_DETECTOR`    | `auto`                 | Face detector: `auto`, `haar`                |
| `MOODLIFT_ROTATE_S`    | `5.0`                  | Seconds between feedback rotation            |

---

## Running Everything

### Development (3 terminals)

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev

# Terminal 3 (optional — test Python directly)
cd python-engine && python web_bridge.py
```

### Using a Process Manager (optional)

Install `concurrently`:
```bash
npm install -g concurrently
```

From the root:
```bash
concurrently \
  "cd backend && npm run dev" \
  "cd frontend && npm run dev"
```

---

## API Documentation

### REST Endpoints

All endpoints are prefixed with `/api`.

#### `GET /api/health`

Returns server + Python status.

```json
{
  "status": "ok",
  "uptime": 123.4,
  "pythonReady": true,
  "timestamp": "2025-01-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

#### `GET /api/mood/current`

Returns current mood state.

```json
{
  "currentMood": "happy",
  "latest": {
    "timestamp": 1700000000.0,
    "emotion": "happy",
    "scores": { "happy": 87.2, "neutral": 8.1, "sad": 2.3, "...": "..." },
    "feedback": "Your smile is contagious — keep spreading that energy.",
    "faceCount": 1
  },
  "detectionCount": 42
}
```

#### `GET /api/mood/history?limit=50`

Returns detection history (max 200).

#### `GET /api/mood/stats`

Returns emotion frequency breakdown.

```json
{
  "emotionCounts": { "happy": 30, "neutral": 15, "sad": 5 },
  "emotionPercentages": { "happy": 60, "neutral": 30, "sad": 10 },
  "detectionCount": 50,
  "sessionDuration": 120000
}
```

#### `GET /api/session/status`

Returns session state.

#### `POST /api/session/start`

Starts session (prefer WebSocket `session:start`).

#### `POST /api/session/stop`

Stops session.

---

## WebSocket Events

Connect to `ws://localhost:3001` using Socket.IO.

### Client → Server

| Event            | Payload                          | Description                         |
|------------------|----------------------------------|-------------------------------------|
| `frame`          | `Uint8Array` (JPEG bytes)        | Send webcam frame for detection     |
| `session:start`  | `{}`, callback(res)              | Start detection session             |
| `session:stop`   | `{}`, callback(res)              | Stop detection session              |
| `history:get`    | `{}`, callback({history})        | Get mood history                    |

### Server → Client

| Event                | Payload                                      | Description                        |
|----------------------|----------------------------------------------|------------------------------------|
| `session:state`      | `{sessionActive, sessionId, pythonReady, …}` | Initial state on connect           |
| `session:started`    | `{sessionId, startedAt}`                     | Session has started                |
| `session:stopped`    | `{sessionId}`                                | Session has stopped                |
| `mood:update`        | `{emotion, scores, feedback, faceCount, …}`  | New detection result               |
| `mood:no_face`       | `{timestamp, frameCount}`                    | Frame processed, no face found     |
| `python:ready`       | —                                            | Python engine is ready             |
| `python:disconnected`| —                                            | Python engine disconnected         |
| `python:error`       | `{error}`                                    | Non-fatal Python error             |
| `python:fatal`       | `{error}`                                    | Fatal Python error                 |

---

## Troubleshooting

### Camera permission denied
- In Chrome: click the lock icon in the address bar → allow camera
- In Firefox: click the camera icon in the address bar
- HTTPS is required for camera access in production (use a reverse proxy with SSL)

### TensorFlow warnings (DeepFace)
These appear in the backend terminal but are harmless:
```
I tensorflow/core/...
W tensorflow/compiler/...
```
They are suppressed with `TF_CPP_MIN_LOG_LEVEL=3` in the bridge. If you still see them, set:
```env
MOODLIFT_BACKEND=fer
```

### "Python not found" / spawn error
Set `PYTHON_BIN` to your full Python path:
```env
# macOS/Linux example:
PYTHON_BIN=/Users/you/moodlift-web/python-engine/.venv/bin/python

# Windows example:
PYTHON_BIN=C:\Users\you\moodlift-web\python-engine\.venv\Scripts\python.exe
```

### dlib / face_recognition install fails (Windows)
```bash
pip install cmake
pip install dlib --verbose
```
Or skip face recognition entirely:
```env
MOODLIFT_DETECTOR=haar
```
And add `--no-face-recognition` to Python args via env.

### WebSocket disconnects in production
Ensure your reverse proxy (nginx, Caddy) supports WebSocket upgrades:
```nginx
location /socket.io/ {
    proxy_pass http://localhost:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

### "Module not found: emotion_detector"
Python files must be in `python-engine/`. Verify:
```bash
ls python-engine/
# Should show: web_bridge.py, emotion_detector.py, feedback_engine.py, ...
```

### Low detection FPS
- Reduce resolution in `CameraFeed.jsx`: change `width: { ideal: 640 }` to `320`
- Increase `CAPTURE_INTERVAL` (lower FPS)
- Switch to FER backend: faster but less accurate

### No emotion scores (scores: {})
Scores are only available when DeepFace or FER returns confidence data. If empty, the dominant emotion is still detected — scores just default to zero.

---

## Deployment

### Build frontend

```bash
cd frontend
npm run build
# Output: frontend/dist/
```

Serve `dist/` with any static host (Vercel, Netlify, S3+CloudFront, nginx).

### Backend production

```bash
cd backend
NODE_ENV=production npm start
```

Use PM2 for process management:
```bash
npm install -g pm2
pm2 start server.js --name moodlift-backend
pm2 save
pm2 startup
```

### CORS in production

Update `.env`:
```env
CORS_ORIGINS=https://yourdomain.com
```

### Environment summary for production

```env
NODE_ENV=production
PORT=3001
CORS_ORIGINS=https://yourdomain.com
PYTHON_BIN=/app/python-engine/.venv/bin/python
PYTHON_ENGINE_DIR=/app/python-engine
MOODLIFT_BACKEND=fer
MOODLIFT_DETECTOR=haar
```

---

## Screenshots

> Place screenshots in `docs/screenshots/` and reference here.

| Dashboard | Active Detection | Analytics |
|-----------|-----------------|-----------|
| `![Dashboard](docs/screenshots/dashboard.png)` | `![Detection](docs/screenshots/detection.png)` | `![Analytics](docs/screenshots/analytics.png)` |

---

## License

MIT © 2025 — Built on MoodLift by AMAN240310
