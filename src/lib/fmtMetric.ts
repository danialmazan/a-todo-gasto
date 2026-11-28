import type { Lang } from "../i18n";
import { eur, eurM, pct } from "./format";
import type { MetricId } from "./metrics";

export type ViewMetric = MetricId | "c100";

/** Valor de una métrica con su unidad, compacto para etiquetas. */
export function fmtMetric(v: number | null | undefined, m: ViewMetric, lang: Lang): string {
  if (v == null || !Number.isFinite(v)) return "–";
  switch (m) {
    case "real":
    case "nominal": return eurM(v, lang, Math.abs(v) >= 1000 ? "short" : "full");
    case "pct_gdp":
    case "pct_total": return pct(v, lang, Math.abs(v) < 1 ? 2 : 1);
    case "real_pc":
    case "nominal_pc":
    case "pps_pc": return eur(v, lang);
    case "c100": return eur(v, lang, 2);
  }
}
