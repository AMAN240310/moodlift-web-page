import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy REST API calls to the backend
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      // Proxy Socket.IO handshake
      "/socket.io": {
        target:    "http://localhost:3001",
        ws:        true,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir:          "dist",
    sourcemap:       false,
    chunkSizeWarningLimit: 1000,
  },
});
