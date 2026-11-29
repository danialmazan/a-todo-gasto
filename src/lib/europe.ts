import type { Europe, GeoInfo } from "../data";
import { europeValue, type MetricId } from "./metrics";

/** Métricas de la sección C. «index» = crecimiento real con base elegida (deflactor de cada país). */
export type EuMetric = Extract<MetricId, "pct_gdp" | "pps_pc" | "pct_total"> | "index";

export const AGG = "EU27_2020";

export class EuropeSeries {
  constructor(readonly eu: Europe, readonly geos: GeoInfo[]) {}
  get years() { return this.eu.years; }
  has(geo: string) { return geo in this.eu.geos; }
  isProvisional(geo: string, y: number) { return this.eu.geos[geo]?.provisional.includes(y) ?? false; }
  hasBreak(geo: string, y: number) { return this.eu.geos[geo]?.breaks.includes(y) ?? false; }

  value(geo: string, code: string, y: number, m: EuMetric, base = 2000): number | null {
    if (m === "index") {
      const a = europeValue(this.eu, geo, code, base, "real"), b = europeValue(this.eu, geo, code, y, "real");
      return a && b != null ? (100 * b) / a : null;
    }
    return europeValue(this.eu, geo, code, y, m);
  }

  /** Países (sin agregados) ordenados de mayor a menor; los que no tienen dato van aparte, nunca como cero. */
  ranking(code: string, y: number, m: EuMetric, base?: number) {
    const rows = this.geos.filter((g) => !g.aggregate && this.has(g.code))
      .map((g) => ({ geo: g.code, v: this.value(g.code, code, y, m, base) }));
    const ok = rows.filter((r) => r.v != null) as { geo: string; v: number }[];
    ok.sort((a, b) => b.v - a.v);
    const missing = rows.filter((r) => r.v == null).map((r) => r.geo);
    return { ok, missing, agg: this.value(AGG, code, y, m, base) };
  }

  /** Último año con dato para un código en todos los países disponibles (año común). */
  commonYear(code: string): number | null {
    const countries = this.geos.filter((g) => !g.aggregate && this.has(g.code)).map((g) => g.code);
    for (let i = this.years.length - 1; i >= 0; i--) {
      const y = this.years[i];
      const n = countries.filter((g) => this.value(g, code, y, "pct_gdp") != null).length;
      if (n >= countries.length - 1) return y; // tolera un país sin dato (p. ej. publicación tardía)
    }
    return null;
  }
}

/** Distancia entre perfiles de gasto: suma de diferencias absolutas del % del total en las 10 divisiones (p.p.).
 *  Medida descriptiva para «países más parecidos». */
export function profileDistance(s: EuropeSeries, a: string, b: string, y: number, divisions: readonly string[]): number | null {
  let d = 0;
  for (const c of divisions) {
    const va = s.value(a, c, y, "pct_total"), vb = s.value(b, c, y, "pct_total");
    if (va == null || vb == null) return null;
    d += Math.abs(va - vb);
  }
  return d;
}
