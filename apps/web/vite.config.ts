import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    sveltekit(),
  ],
  ssr: {
    noExternal: ["postgres", "@wc2026/shared"],
  },
});