// @ts-check
import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";

// Static site; only src/pages/api/boi-rate.ts runs on request (prerender = false).
export default defineConfig({
  adapter: vercel(),
});
