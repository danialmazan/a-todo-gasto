/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Publicación prevista: https://danielalmazan.com/a-todo-gasto/ (cambiable con BASE_PATH)
export default defineConfig({
  base: process.env.BASE_PATH ?? "/a-todo-gasto/",
  plugins: [react()],
  build: {
    target: "es2020",
    sourcemap: false,
    rolldownOptions: {
      input: {
        es: fileURLToPath(new URL("./index.html", import.meta.url)),
        en: fileURLToPath(new URL("./en/index.html", import.meta.url)),
      },
    },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
