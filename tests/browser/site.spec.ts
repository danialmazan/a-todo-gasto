import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Último total de España según los datos exportados (cambia con cada publicación de IGAE).
const spain = JSON.parse(readFileSync(new URL("../../public/data/spain.json", import.meta.url), "utf8"));
const lastTotal = (spain.nominal.TOTAL[spain.years.length - 1] as number).toLocaleString("es-ES", { useGrouping: "always" } as Intl.NumberFormatOptions);

// Pruebas herméticas: sin scripts externos (pie de danielalmazan.com, analítica).
test.beforeEach(async ({ page }) => {
  await page.route(/danielalmazan\.com|cloudflareinsights\.com/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.setItem("idioma", "es"); } catch { /* */ } });
});

const errors = (page: Page) => {
  const list: string[] = [];
  page.on("pageerror", (e) => list.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED|net::/.test(m.text())) list.push(m.text()); });
  return list;
};

test("opening shows the total and key figures without errors", async ({ page }) => {
  const errs = errors(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "A todo gasto" })).toBeVisible();
  await expect(page.locator(".banded")).toHaveAttribute("aria-label", new RegExp(`${lastTotal.replace(".", "\\.")} millones de euros`));
  await expect(page.locator(".stats")).toContainText("del PIB");
  expect(errs).toEqual([]);
});

test("section A: selecting a function opens its card and updates the URL", async ({ page, isMobile }) => {
  await page.goto("./#en-que");
  const target = isMobile
    ? page.locator(".hundred .row", { hasText: "Protección social" })
    : page.getByRole("button", { name: /^Protección social:/ });
  await target.first().click();
  await expect(page).toHaveURL(/cat=GF10/);
  await expect(page.locator(".card h3")).toHaveText("Protección social");
  await expect(page.locator(".card")).toContainText("Frente a la UE27");
});

test("deep link to a group opens its card", async ({ page }) => {
  await page.goto("./?cat=GF1005#en-que");
  await expect(page.locator(".card h3")).toHaveText("Desempleo");
  await expect(page.locator(".card")).toContainText("Parte de Protección social");
});

test("English route is localised and keeps the query when switching language", async ({ page }) => {
  await page.goto("./en/?cat=GF07#en-que");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "What do we spend on?" })).toBeVisible();
  await expect(page.locator('.lang a[hreflang="es"]')).toHaveAttribute("href", /\?cat=GF07#en-que$/);
});

test("Europe and context sections load lazily and render", async ({ page }) => {
  await page.goto("./#europa");
  await expect(page.locator(".rank-row")).toHaveCount(30);
  await expect(page.locator(".rank-meta")).toContainText("España: puesto");
  await page.goto("./?dcat=GF1002&ind=pop65#contexto");
  await expect(page.locator(".scatter .dot.es")).toHaveCount(1);
  await expect(page.locator("#contexto .insight")).toContainText("UE27");
});

test("change decomposition sums to the total", async ({ page }) => {
  await page.goto("./?de=2010&a=2014#cambio");
  await expect(page.locator(".deco-sum")).toContainText("−5,1 %");
  await expect(page.locator(".deco-svg")).toContainText("(100 %)");
});

test("no horizontal overflow", async ({ page }) => {
  await page.goto("./?cat=GF10&ctx=gov,ev");
  for (const id of ["en-que", "cambio", "europa", "contexto", "metodologia"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
  }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(1);
});

test("accessibility: no serious or critical axe violations", async ({ page }) => {
  await page.goto("./?ctx=gov,ev");
  for (const id of ["en-que", "cambio", "europa", "contexto", "metodologia"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
  }
  await expect(page.locator(".rank-row").first()).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.length} (${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")})`)).toEqual([]);
});
