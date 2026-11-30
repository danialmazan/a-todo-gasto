import type { Category, GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, colorVar, shortName } from "../lib/cofog";
import type { EuMetric, EuropeSeries } from "../lib/europe";
import { Flag, geoName } from "./Geo";
import { fmtDiff, fmtEu } from "./Ranking";
import { CatIcon } from "./ui";
import { ChartActions } from "./ChartActions";


/** C3 · España frente a otro país (o la UE27): barras alineadas con escala común, ordenadas por diferencia. */
export function PairBars({ s, geos, cats, partner, year, metric, onSelect, selectedCode }: {
  s: EuropeSeries; geos: GeoInfo[]; cats: Category[]; partner: string; year: number; metric: Exclude<EuMetric, "index">;
  onSelect: (code: string) => void; selectedCode: string;
}) {
  const t = useT(), lang = useLang();
  const rows = DIVISIONS.map((c) => ({ c, es: s.value("ES", c, year, metric), p: s.value(partner, c, year, metric) }))
    .filter((r) => r.es != null && r.p != null) as { c: string; es: number; p: number }[];
  rows.sort((a, b) => Math.abs(b.es - b.p) - Math.abs(a.es - a.p));
  const max = Math.max(...rows.flatMap((r) => [r.es, r.p]), 0.0001);
  const pg = geos.find((g) => g.code === partner), eg = geos.find((g) => g.code === "ES");
  const label = (c: string) => shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c);
  if (!rows.length) return <p className="note">{t.c.sinDato(geoName(geos, partner, lang))}</p>;
  // Fila de gasto total, con su propia escala (es varias veces mayor que cualquier función).
  const tEs = s.value("ES", "TOTAL", year, metric), tP = s.value(partner, "TOTAL", year, metric);
  const tMax = Math.max(tEs ?? 0, tP ?? 0) || 1;

  return (
    <div className="pair">
      <div className="pair-key">
        <span><span className="k es" /> <Flag geo={eg} size={16} /> {geoName(geos, "ES", lang)}</span>
        <span><span className="k other" /> <Flag geo={pg} size={16} /> {geoName(geos, partner, lang)}</span>
      </div>
      <ul className="pair-rows">
        {metric !== "pct_total" && tEs != null && tP != null && (
          <li className="total-row" style={{ ["--cat" as string]: "var(--ink)" }}>
            <span className="pair-name static">{t.c.total}</span>
            <span className="pair-bars">
              <span className="b es"><i style={{ width: `${(100 * tEs) / tMax}%` }} /><em>{fmtEu(tEs, metric, lang)}</em></span>
              <span className="b other"><i style={{ width: `${(100 * tP) / tMax}%` }} /><em>{fmtEu(tP, metric, lang)}</em></span>
            </span>
            <span className={`pair-diff ${tEs >= tP ? "more" : "less"}`}>{fmtDiff(tEs, tP, metric, lang)}</span>
          </li>
        )}
        {rows.map((r) => (
          <li key={r.c} className={selectedCode === r.c ? "sel" : undefined} style={{ ["--cat" as string]: colorVar(r.c) }}>
            <button type="button" className="pair-name" onClick={() => onSelect(r.c)}>
              <span style={{ color: colorVar(r.c) }}><CatIcon code={r.c} /></span>{label(r.c)}
            </button>
            <span className="pair-bars">
              <span className="b es"><i style={{ width: `${(100 * r.es) / max}%` }} /><em>{fmtEu(r.es, metric, lang)}</em></span>
              <span className="b other"><i style={{ width: `${(100 * r.p) / max}%` }} /><em>{fmtEu(r.p, metric, lang)}</em></span>
            </span>
            <span className={`pair-diff ${r.es >= r.p ? "more" : "less"}`}>{fmtDiff(r.es, r.p, metric, lang)}</span>
          </li>
        ))}
      </ul>
      <ChartActions file="comparacion" meta={{ title: t.c.c3, subtitle: String(year), source: t.share.srcEu, section: "europa" }}
        csv={() => [["cofog", geoName(geos, "ES", lang), geoName(geos, partner, lang), t.c.diferencia], [t.c.total, tEs, tP, tEs != null && tP != null ? tEs - tP : null], ...rows.map((r) => [label(r.c), r.es, r.p, r.es - r.p])]} />
    </div>
  );
}
