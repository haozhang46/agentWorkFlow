import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { createDifyApiMiddleware } from "./server/difyApi.mjs";

function difyApiPlugin(): Plugin {
  return {
    name: "dify-api",
    configureServer(server) {
      server.middlewares.use(createDifyApiMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createDifyApiMiddleware());
    },
  };
}

export default defineConfig({
  plugins: [react(), difyApiPlugin()],
  server: {
    host: "127.0.0.1",
    port: 3847,
  },
  preview: {
    host: "127.0.0.1",
    port: 3847,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "oxlint/**/*.test.ts"],
  },
});
