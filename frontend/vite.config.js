import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5185,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8185", changeOrigin: false },
      "/docs": { target: "http://127.0.0.1:8185", changeOrigin: false },
      "/openapi.json": { target: "http://127.0.0.1:8185", changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
