import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    allowedHosts: ["470430f2-b39a-4ee6-b088-776ff020f65a--5173.westus3.adcproxy.io"],
  },
});
