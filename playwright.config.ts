import { defineConfig, devices } from "@playwright/test";

/** Pruebas en navegador contra el build de producción (vite preview). */
export default defineConfig({
  testDir: "tests/browser",
  timeout: 60_000,
  fullyParallel: true,
  workers: 2,
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:5195/a-todo-gasto/", trace: "retain-on-failure", locale: "es-ES" },
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --port 5195 --strictPort",
    url: "http://127.0.0.1:5195/a-todo-gasto/",
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    // channel "chrome": usa el Chrome instalado (sin descargar navegadores de Playwright).
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "chromium-phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
});
