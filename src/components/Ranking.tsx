import type { GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar } from "../lib/cofog";
import { AGG, type EuMetric, type EuropeSeries } from "../lib/europe";
import { fmtMetric } from "../lib/fmtMetric";
import { num, pp } from "../lib/format";
import { Flag, geoName } from "./Geo";
import { ChartActions } from "./ChartActions";


export type DiffRef = "none" | "ES" | typeof AGG;

export const fmtEu = (v: number | null, m: EuMetric, lang: "es" | "en") =>
  m === "index" ? (v == null ? "–" : num(v, lang, 0)) : fmtMetric(v, m, lang);

/** Diferencia frente a la referencia: p.p. para porcentajes, % para PPS e índice. */
export function fmtDiff(v: number, ref: number, m: EuMetric, lang: "es" | "en") {
  if (m === "pct_gdp" || m === "pct_total") return pp(v - ref, lang, m === "pct_gdp" && Math.abs(v - ref) < 1 ? 2 : 1);
  const r = (100 * (v - ref)) / ref;
  return `${r > 0 ? "+" : r < 0 ? "−" : "±"}${num(Math.abs(r), lang, 0)}${lang === "es" ? " %" : "%"}`;
}

/** C1 · Ranking de países. Filas HTML con transición de posición al cambiar de año o de medida. */
export function Ranking({ s, geos, code, year, metric, diff, selected, onToggle }: {
  s: EuropeSeries; geos: GeoInfo[]; code: string; year: number; metric: EuMetric; diff: DiffRef;
  selected: string[]; onToggle: (geo: string) => void;
}) {
  const t = useT(), lang = useLang();
  const r = s.ranking(code, year, metric);
  const max = Math.max(...r.ok.map((d) => d.v), r.agg ?? 0) || 1;
  const rowH = 30;
  const order = new Map(r.ok.map((d, i) => [d.geo, i]));
  const all = geos.filter((g) => !g.aggregate && s.has(g.code));
  const refV = diff === "none" ? null : diff === AGG ? r.agg : r.ok.find((d) => d.geo === "ES")?.v ?? null;
  const esRank = r.ok.findIndex((d) => d.geo === "ES");

  return (
    <div className="ranking" style={{ ["--cat" as string]: colorVar(code) }}>
      <p className="rank-meta">
        {esRank >= 0 && <strong>{t.c.puesto(esRank + 1, r.ok.length)}</strong>}
        {r.agg != null ? <span className="agg-key"><svg width="22" height="10" aria-hidden="true"><line x1="1" x2="21" y1="5" y2="5" /></svg>{t.c.ue27Ref}: {fmtEu(r.agg, metric, lang)}</span>
          : <span className="soft">{t.c.ue27Desde}</span>}
      </p>
      <div className="rank-rows" style={{ height: r.ok.length * rowH }}>
        {r.agg != null && (
          <div className="agg-line" style={{ left: `calc(var(--bar-x) + (100% - var(--bar-x) - var(--val-w)) * ${r.agg / max})` }} aria-hidden="true" />
        )}
        {all.map((g) => {
          const i = order.get(g.code);
          if (i == null) return null;
          const v = r.ok[i].v;
          const isEs = g.code === "ES";
          const sel = selected.includes(g.code);
          return (
            <button key={g.code} type="button" className={`rank-row${isEs ? " es" : ""}${sel ? " sel" : ""}`}
              style={{ transform: `translateY(${i * rowH}px)` }} aria-pressed={sel} onClick={() => onToggle(g.code)}>
              <span className="pos">{i + 1}</span>
              <Flag geo={g} />
              <span className="name">{geoName(geos, g.code, lang)}{s.isProvisional(g.code, year) ? "*" : ""}</span>
              <span className="track"><i style={{ width: `${(100 * v) / max}%` }} /></span>
              <span className="val">{refV != null && g.code !== diff ? fmtDiff(v, refV, metric, lang) : fmtEu(v, metric, lang)}</span>
            </button>
          );
        })}
      </div>
      {r.missing.length > 0 && <p className="note">{t.c.sinDato(r.missing.map((g) => geoName(geos, g, lang)).join(", "))}</p>}
      <ChartActions file="ranking" meta={{ title: t.c.c1, subtitle: String(year), source: t.share.srcEu, section: "europa" }}
        csv={() => [["#", t.c.pais, metric], ...r.ok.map((d, i) => [i + 1, geoName(geos, d.geo, lang), d.v]), ["", geoName(geos, AGG, lang), r.agg], ...r.missing.map((g) => ["", geoName(geos, g, lang), null])]} />
    </div>
  );
}
