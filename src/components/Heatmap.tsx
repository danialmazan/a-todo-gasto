import { useEffect, useState } from "react";
import type { Category, GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, colorVar, shortName } from "../lib/cofog";
import { AGG, type EuMetric, type EuropeSeries } from "../lib/europe";
import { Flag, geoName } from "./Geo";
import { fmtDiff, fmtEu, type DiffRef } from "./Ranking";
import { CatIcon } from "./ui";
import { ChartActions } from "./ChartActions";



/** Colores reales del tema (para mezclar y elegir el texto con contraste suficiente). */
function useThemeHex(): Record<string, [number, number, number]> {
  const read = () => {
    const cs = getComputedStyle(document.documentElement);
    // El canvas normaliza cualquier color CSS («#fff», «#FFFFFF», «rgb()») a «#rrggbb» (el CSS de producción va minificado).
    const ctx = document.createElement("canvas").getContext("2d")!;
    const hex = (v: string) => {
      ctx.fillStyle = "#000"; ctx.fillStyle = cs.getPropertyValue(v).trim() || "#000";
      const h = String(ctx.fillStyle).replace("#", "");
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
    };
    return Object.fromEntries(["--panel", "--ink", "--hm-more", "--hm-less", ...DIVISIONS.map((d) => `--c${d.slice(2)}`)].map((v) => [v, hex(v)]));
  };
  const [c, setC] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setC(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return c;
}
const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x * k + b[i] * (1 - k)));
const lum = (c: number[]) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Negro o blanco, el que dé más contraste con el fondo (≥ 4,5:1 en la práctica). */
const textFor = (bg: number[]) => { const L = lum(bg); return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? "#000" : "#fff"; };

/** C4 · Mapa de calor países × funciones. En modo «valor» el color se normaliza por columna (cada función
 *  tiene magnitudes muy distintas); en modo diferencia, escala divergente centrada en la referencia. */
const COLS = [...DIVISIONS, "TOTAL"] as const;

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
  const colStats = Object.fromEntries(COLS.map((c) => {
    const vals = countries.map((g) => v(g, c)).filter((x): x is number => x != null);
    const r = ref(c);
    const maxAbs = r == null ? 0 : Math.max(...vals.map((x) => Math.abs(x - r)), 1e-9);
    return [c, { min: Math.min(...vals), max: Math.max(...vals), maxAbs }];
  }));
  const theme = useThemeHex();
  const cellBg = (g: string, c: string): number[] | null => {
    const x = v(g, c);
    if (x == null) return null;
    const st = colStats[c], r = ref(c);
    if (r != null) return mix(theme[x >= r ? "--hm-more" : "--hm-less"], theme["--panel"], Math.max(0.04, Math.abs(x - r) / st.maxAbs));
    return mix(c === "TOTAL" ? theme["--ink"] : theme[`--c${c.slice(2)}`], theme["--panel"], Math.max(0.06, (x - st.min) / (st.max - st.min || 1)));
  };
  const cellStyle = (g: string, c: string) => { const bg = cellBg(g, c); return bg ? { background: `rgb(${bg.join(",")})`, color: textFor(bg) } : undefined; };
  const label = (c: string) => (c === "TOTAL" ? t.c.total : shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c));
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
            {COLS.map((c) => (
              <th key={c} scope="col" className={c === "TOTAL" ? "tot" : undefined} aria-sort={sortBy === c ? "descending" : undefined}>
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
              {COLS.map((c) => <td key={c} className={c === "TOTAL" ? "tot" : undefined}>{cell(AGG, c)}</td>)}
            </tr>
          )}
          {rows.map((g) => (
            <tr key={g} className={`${g === "ES" ? "es" : ""}${selected.includes(g) ? " sel" : ""}`}>
              <th scope="row"><Flag geo={geos.find((x) => x.code === g)} size={16} /> {geoName(geos, g, lang)}</th>
              {COLS.map((c) => (
                <td key={c} className={[selectedCode === c ? "col-sel" : "", c === "TOTAL" ? "tot" : ""].join(" ").trim() || undefined} style={cellStyle(g, c)}>
                  <button type="button" onClick={() => onCell(g, c)} aria-label={`${geoName(geos, g, lang)}, ${label(c)}: ${cell(g, c)}`}>{cell(g, c)}</button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ChartActions file="mapa" table={false} meta={{ title: t.c.c4, subtitle: String(year), source: t.share.srcEu, section: "europa" }}
        csv={() => [[t.c.pais, ...COLS.map(label)], ...[AGG, ...rows].map((g) => [geoName(geos, g, lang), ...COLS.map((c) => v(g, c))])]} />
    </div>
  );
}
