/**
 * useSocket.js — Manages Socket.IO connection and maps events to Zustand store.
 */
import { useEffect, useRef } from "react";
import { io }                from "socket.io-client";
import useMoodStore          from "../context/useMoodStore";

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || "";   // empty = same origin (via Vite proxy)

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect:     false,
      reconnection:    true,
      reconnectionDelay:      1000,
      reconnectionDelayMax:   5000,
      reconnectionAttempts:   Infinity,
      transports: ["websocket", "polling"],
    });
  }
  return socketInstance;
}

export function useSocket() {
  const store = useMoodStore();
  const storeRef = useRef(store);
  storeRef.current = store;

  useEffect(() => {
    const socket = getSocket();

    const s = storeRef.current;

    // ── Connect / disconnect ─────────────────────────────────────────────
    socket.on("connect",    () => s.setConnected(true));
    socket.on("disconnect", () => {
      s.setConnected(false);
      s.setPythonReady(false);
    });

    // ── Python engine status ─────────────────────────────────────────────
    socket.on("python:ready",       () => s.setPythonReady(true));
    socket.on("python:disconnected",() => s.setPythonReady(false));
    socket.on("python:error",       (d) => console.warn("[Python error]", d.error));
    socket.on("python:fatal",       (d) => console.error("[Python fatal]", d.error));

    // ── Session events ───────────────────────────────────────────────────
    socket.on("session:state",   (d) => s.setSessionState(d));
    socket.on("session:started", (d) => s.startSession(d));
    socket.on("session:stopped", ()  => s.stopSession());

    // ── Detection events ─────────────────────────────────────────────────
    socket.on("mood:update",  (d) => s.applyDetection(d));
    socket.on("mood:no_face", ()  => s.setNoFace());

    socket.connect();

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("python:ready");
      socket.off("python:disconnected");
      socket.off("python:error");
      socket.off("python:fatal");
      socket.off("session:state");
      socket.off("session:started");
      socket.off("session:stopped");
      socket.off("mood:update");
      socket.off("mood:no_face");
    };
  }, []);

  return socketInstance;
}
