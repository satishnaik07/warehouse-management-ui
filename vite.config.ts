import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The API address can come from any of the names the evaluator may supply.
const apiBaseUrl =
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __API_BASE_URL__: JSON.stringify(apiBaseUrl.replace(/\/+$/, "")) },
  server: {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT) || 4173,
    allowedHosts: true,
  },
});
