import type { Lang } from "../i18n";

/** Parejas sugeridas gasto ↔ indicador (sección D). Solo indicadores auditados (docs/DATA_AUDIT.md). */
export const PAIRINGS: { code: string; indicators: string[] }[] = [
  { code: "GF1002", indicators: ["pop65", "pop80", "oldage_dep"] },  // Edad avanzada
  { code: "GF07", indicators: ["pop65", "pop80", "health_private"] }, // Sanidad
  { code: "GF09", indicators: ["pop0_17"] },                          // Educación
  { code: "GF1004", indicators: ["pop0_17", "fertility"] },           // Familia e hijos
  { code: "GF1005", indicators: ["unemployment"] },                   // Desempleo
  { code: "GF0107", indicators: ["debt"] },                           // Operaciones de deuda pública (intereses)
  { code: "GF0405", indicators: ["density"] },                        // Transporte
  { code: "GF1006", indicators: ["home_own", "housing_overburden"] }, // Vivienda (protección social)
  { code: "TOTAL", indicators: ["gdp_pc_pps", "pop65"] },
];

export const UNIT_EN: Record<string, string> = { "hijos por mujer": "children per woman", "hab./km²": "people per km²", "% PIB": "% of GDP" };
export const unitOf = (u: string, lang: Lang) => (lang === "en" ? UNIT_EN[u] ?? u : u);

/** Recta de mínimos cuadrados ordinarios, sin ponderar (descriptiva). */
export function ols(pts: { x: number; y: number }[]): { a: number; b: number; r2: number; n: number } | null {
  const n = pts.length;
  if (n < 5) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const p of pts) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); syy += (p.y - my) ** 2; }
  if (sxx === 0 || syy === 0) return null;
  const b = sxy / sxx;
  return { a: my - b * mx, b, r2: (sxy * sxy) / (sxx * syy), n };
}
