import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  // The site is served under /gita/ (see the rewrite in vercel.json)
  base: "/gita/",
  plugins: [react(), tailwindcss()],
});
