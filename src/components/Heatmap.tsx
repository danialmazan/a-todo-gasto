import { useState } from "react";
import type { Category, GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, colorVar, shortName } from "../lib/cofog";
import { AGG, type EuMetric, type EuropeSeries } from "../lib/europe";
import { Flag, geoName } from "./Geo";
import { fmtDiff, fmtEu, type DiffRef } from "./Ranking";
import { CatIcon } from "./ui";

/** C4 · Mapa de calor países × funciones. En modo «valor» el color se normaliza por columna (cada función
 *  tiene magnitudes muy distintas); en modo diferencia, escala divergente centrada en la referencia. */
export function Heatmap({ s, geos, cats, year, metric, diff, selected, selectedCode, onCell }: {
  s: EuropeSeries; geos: GeoInfo[]; cats: Category[]; year: number; metric: Exclude<EuMetric, "index">; diff: DiffRef;
  selected: string[]; selectedCode: string; onCell: (geo: string, code: string) => void;
}) {
  const t = useT(), lang = useLang();
  const [sortBy, setSortBy] = useState<string>(selectedCode.length === 4 ? selectedCode : "GF10");
  const countries = geos.filter((g) => s.has(g.code) && !g.aggregate).map((g) => g.code);
  const v = (g: string, c: string) => s.value(g, c, year, metric);
  const ref = (c: string) => (diff === "none" ? null : v(diff, c));
  const rows = [...countries].sort((a, b) => (v(b, sortBy) ?? -Infinity) - (v(a, sortBy) ?? -Infinity));
  const colStats = Object.fromEntries(DIVISIONS.map((c) => {
    const vals = countries.map((g) => v(g, c)).filter((x): x is number => x != null);
    const r = ref(c);
    const maxAbs = r == null ? 0 : Math.max(...vals.map((x) => Math.abs(x - r)), 1e-9);
    return [c, { min: Math.min(...vals), max: Math.max(...vals), maxAbs }];
  }));
  const fill = (g: string, c: string) => {
    const x = v(g, c);
    if (x == null) return undefined;
    const st = colStats[c], r = ref(c);
    if (r != null) {
      const k = Math.round((100 * Math.abs(x - r)) / st.maxAbs);
      return `color-mix(in srgb, ${x >= r ? "var(--hm-more)" : "var(--hm-less)"} ${Math.max(4, k)}%, var(--panel))`;
    }
    const k = Math.round((100 * (x - st.min)) / (st.max - st.min || 1));
    return `color-mix(in srgb, ${colorVar(c)} ${Math.max(6, k)}%, var(--panel))`;
  };
  const textOn = (g: string, c: string) => {
    const x = v(g, c), st = colStats[c], r = ref(c);
    if (x == null) return "";
    const k = r != null ? Math.abs(x - r) / st.maxAbs : (x - st.min) / (st.max - st.min || 1);
    return k > 0.62 ? " dark" : "";
  };
  const label = (c: string) => shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c);
  const cell = (g: string, c: string) => {
    const x = v(g, c), r = ref(c);
    if (x == null) return "–";
    return r != null && g !== diff ? fmtDiff(x, r, metric, lang) : fmtEu(x, metric, lang);
  };
  const aggRow = s.has(AGG) ? AGG : null;

  return (
    <div className="heat-wrap">
      <table className="heat">
        <thead>
          <tr>
            <th scope="col" className="corner">{t.c.pais}</th>
            {DIVISIONS.map((c) => (
              <th key={c} scope="col" aria-sort={sortBy === c ? "descending" : undefined}>
                <button type="button" onClick={() => setSortBy(c)} title={t.c.ordenar(label(c))} className={sortBy === c ? "on" : undefined}>
                  <span style={{ color: colorVar(c) }}><CatIcon code={c} /></span>
                  <span className="hl">{label(c)}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {aggRow && (
            <tr className="agg">
              <th scope="row"><Flag geo={geos.find((g) => g.code === AGG)} size={16} /> {geoName(geos, AGG, lang)}</th>
              {DIVISIONS.map((c) => <td key={c}>{cell(AGG, c)}</td>)}
            </tr>
          )}
          {rows.map((g) => (
            <tr key={g} className={`${g === "ES" ? "es" : ""}${selected.includes(g) ? " sel" : ""}`}>
              <th scope="row"><Flag geo={geos.find((x) => x.code === g)} size={16} /> {geoName(geos, g, lang)}</th>
              {DIVISIONS.map((c) => (
                <td key={c} className={`${selectedCode === c ? "col-sel" : ""}${textOn(g, c)}`} style={{ background: fill(g, c) }}>
                  <button type="button" onClick={() => onCell(g, c)} aria-label={`${geoName(geos, g, lang)}, ${label(c)}: ${cell(g, c)}`}>{cell(g, c)}</button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
