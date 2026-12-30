import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";

// Keep server NODE_ENV out of Vite production builds.
const file = new URL("../.env", import.meta.url);
if (existsSync(file))
  process.env.VITE_API_URL ??= parse(readFileSync(file)).VITE_API_URL;

export default defineConfig({
  plugins: [react(), tailwind()],

  server: { strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/recharts/")) return "recharts";
          if (
            id.includes("/node_modules/victory-vendor/") ||
            id.includes("/node_modules/d3-")
          )
            return "graphics";
        },
      },
    },
  },
});
