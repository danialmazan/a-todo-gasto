import type { Europe, Spain } from "../data";

/** Métricas (docs/METODOLOGIA.md §3). Mismas fórmulas que pipeline/metrics.py; los tests
 *  comparan con los valores que exporta el pipeline. */
export type MetricId = "real" | "pct_gdp" | "real_pc" | "nominal" | "nominal_pc" | "pct_total" | "pps_pc";
export const METRICS: MetricId[] = ["real", "pct_gdp", "real_pc", "nominal", "nominal_pc", "pct_total", "pps_pc"];

type Arr = (number | null)[];
interface Macro { years: number[]; gdp: Arr; deflator: Arr; pop: Arr; ppp: Arr }

function at(years: number[], arr: Arr | undefined, y: number): number | null {
  if (!arr) return null;
  const i = years.indexOf(y);
  return i < 0 ? null : arr[i] ?? null;
}

export function metricValue(nominal: number | null, total: number | null, macro: Macro, year: number, m: MetricId): number | null {
  if (nominal == null) return null;
  const g = nominal;
  const d = at(macro.years, macro.deflator, year);
  const p = at(macro.years, macro.pop, year);
  const gdp = at(macro.years, macro.gdp, year);
  const ppp = at(macro.years, macro.ppp, year);
  switch (m) {
    case "nominal": return g;
    case "real": return d ? (g * 100) / d : null;
    case "real_pc": return d && p ? ((g * 100) / d) * 1e6 / p : null;
    case "nominal_pc": return p ? (g * 1e6) / p : null;
    case "pct_gdp": return gdp ? (100 * g) / gdp : null;
    case "pct_total": return total ? (100 * g) / total : null;
    case "pps_pc": return ppp && p ? (g * 1e6) / ppp / p : null;
  }
}

/** Acceso cómodo a la serie española (IGAE + macro Eurostat). */
export class SpainSeries {
  constructor(readonly s: Spain) {}
  get years() { return this.s.years; }
  get last() { return this.s.years[this.s.years.length - 1]; }
  isProvisional(y: number) { return this.s.provisional[this.s.years.indexOf(y)] ?? false; }
  nominal(code: string, y: number): number | null { return at(this.s.years, this.s.nominal[code], y); }
  value(code: string, y: number, m: MetricId): number | null {
    return metricValue(this.nominal(code, y), this.nominal("TOTAL", y), this.s.macro, y, m);
  }
  series(code: string, m: MetricId): { year: number; value: number }[] {
    return this.s.years.flatMap((y) => { const v = this.value(code, y, m); return v == null ? [] : [{ year: y, value: v }]; });
  }
  /** Variación relativa (%) entre dos años en la métrica dada. */
  change(code: string, from: number, to: number, m: MetricId = "real"): number | null {
    const a = this.value(code, from, m), b = this.value(code, to, m);
    return a && b != null ? 100 * (b / a - 1) : null;
  }
}

export function europeValue(eu: Europe, geo: string, code: string, y: number, m: MetricId): number | null {
  const g = eu.geos[geo];
  if (!g) return null;
  const macro = { years: eu.years, gdp: g.gdp, deflator: g.deflator, pop: g.pop, ppp: g.ppp };
  return metricValue(at(eu.years, g.nominal[code], y), at(eu.years, g.nominal.TOTAL, y), macro, y, m);
}
