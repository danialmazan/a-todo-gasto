import type { GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar } from "../lib/cofog";
import { countryColors } from "../lib/countryColors";
import { AGG, type EuMetric, type EuropeSeries } from "../lib/europe";
import { num, pp } from "../lib/format";
import { useWidth } from "../lib/hooks";
import { Tip, ValueAxis, YearAxis, axisFmt, linear, niceMax, niceTicks, useYearHover } from "./charts";
import { geoName } from "./Geo";
import { fmtEu } from "./Ranking";
import { ChartActions } from "./ChartActions";


export type LineMetric = EuMetric | "diff";

/** C2 · Evolución por países: cada país con un color propio (representativo si es posible), la UE27 discontinua
 *  y etiqueta directa al final de cada línea. */
export function CountryLines({ s, geos, code, metric, base, countries, onRemove }: {
  s: EuropeSeries; geos: GeoInfo[]; code: string; metric: LineMetric; base: number; countries: string[];
  onRemove: (g: string) => void;
}) {
  const t = useT(), lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const narrow = width < 600;
  const years = s.years.filter((y) => y < s.years[s.years.length - 1] || countries.some((g) => s.value(g, code, y, "pct_gdp") != null));
  const shown = metric === "diff" ? ["ES"] : countries;
  const val = (g: string, y: number): number | null => {
    if (metric === "diff") {
      const a = s.value("ES", code, y, "pct_gdp"), b = s.value(AGG, code, y, "pct_gdp");
      return a != null && b != null ? a - b : null;
    }
    return s.value(g, code, y, metric, base);
  };
  const series = shown.map((g) => ({ g, pts: years.map((y) => ({ y, v: val(g, y) })).filter((p) => p.v != null) as { y: number; v: number }[] }));
  const all = series.flatMap((d) => d.pts.map((p) => p.v));
  const W = Math.max(width, 300), H = narrow ? 280 : 340;
  const labW = narrow ? 0 : 120;
  const m = { t: 24, r: 12 + labW, b: 28, l: narrow ? 40 : 52 };
  const x = linear([years[0], years[years.length - 1] + 1], [m.l, W - m.r]);
  let yMin = 0, yMax = niceMax(Math.max(...all, 0.0001));
  if (metric === "index") { yMin = Math.floor(Math.min(100, ...all) / 20) * 20; yMax = Math.ceil(Math.max(100, ...all) / 20) * 20; }
  if (metric === "diff") { const e = Math.max(1, ...all.map(Math.abs)); yMin = -Math.ceil(e); yMax = Math.ceil(e); }
  const y = linear([yMin, yMax], [H - m.b, m.t]);
  const ticks = niceTicks(yMin, yMax, narrow ? 4 : 5);
  const { hy, handlers, onKey } = useYearHover(years);
  const cc = countryColors(countries.filter((g) => g !== AGG));
  const style = (g: string) => (metric === "diff" ? { stroke: colorVar(code), w: 3, dash: "" }
    : g === AGG ? { stroke: "var(--ink)", w: 2.2, dash: "6 4" } : { stroke: cc[g] ?? "var(--muted)", w: g === "ES" ? 3.2 : 2.2, dash: "" });
  const fmt = (v: number | null) => (metric === "diff" ? (v == null ? "–" : pp(v, lang, 1)) : fmtEu(v, metric, lang));
  const ends = series.filter((d) => d.pts.length).map((d) => ({ g: d.g, y: y(d.pts[d.pts.length - 1].v) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  const line = (pts: { y: number; v: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.y + 0.5).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
  const unit = metric === "diff" ? t.c.difEsUeDesc : metric === "index" ? t.b.indiceDesc(base) : metric === "pps_pc" ? "PPS" : metric === "pct_gdp" ? (lang === "es" ? "% del PIB" : "% of GDP") : (lang === "es" ? "% del gasto total" : "% of total spending");

  return (
    <div className="traj" ref={ref} data-chart="paises">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={`${t.c.c2} (${unit})`} tabIndex={0} onKeyDown={onKey}>
        <ValueAxis y={y} x0={m.l} x1={W - m.r} ticks={ticks} fmt={metric === "index" || metric === "diff" ? (v) => num(v, lang) : axisFmt(metric, lang)} />
        {(metric === "index" || metric === "diff") && <line x1={m.l} x2={W - m.r} y1={y(metric === "index" ? 100 : 0)} y2={y(metric === "index" ? 100 : 0)} className="ref100" />}
        {/* España y la UE27 encima del resto */}
        {[...series].sort((a, b) => (a.g === "ES" ? 1 : a.g === AGG ? 0.5 : 0) - (b.g === "ES" ? 1 : b.g === AGG ? 0.5 : 0)).map((d) => {
          const st = style(d.g);
          return <path key={d.g} d={line(d.pts)} className="tline" stroke={st.stroke} strokeWidth={st.w} strokeDasharray={st.dash} />;
        })}
        {metric === "diff" && series[0]?.pts.length > 0 && (
          <path d={`${line(series[0].pts)}L${x(series[0].pts[series[0].pts.length - 1].y + 0.5)} ${y(0)}L${x(series[0].pts[0].y + 0.5)} ${y(0)}Z`} className="diff-area" style={{ fill: colorVar(code) }} />
        )}
        {!narrow && ends.map((e) => (
          <text key={e.g} x={W - m.r + 8} y={e.y + 4} className="end-lbl" fill={style(e.g).stroke}>
            {metric === "diff" ? t.c.difEsUe : geoName(geos, e.g, lang)}
          </text>
        ))}
        <YearAxis x={x} y0={H - m.b} years={[years[0], years[years.length - 1]]} narrow={narrow} />
        <text x={m.l} y={12} className="axis-unit">{unit}</text>
        {hy != null && <line x1={x(hy + 0.5)} x2={x(hy + 0.5)} y1={m.t} y2={H - m.b} className="cross" />}
        <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} fill="transparent" {...handlers(x)} />
        {hy != null && (
          <Tip x={x(hy + 0.5)} y={m.t} w={narrow ? 180 : 210} left={x(hy + 0.5) > (W - labW) / 2} title={String(hy)}
            rows={series.map((d) => ({ d, v: d.pts.find((p) => p.y === hy)?.v ?? null }))
              .sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity))
              .map(({ d, v }) => ({ k: metric === "diff" ? t.c.difEsUe : geoName(geos, d.g, lang), v: fmt(v), c: style(d.g).stroke }))} />
        )}
      </svg>
      {metric !== "diff" && (
        <ul className="series-chips">
          {countries.map((g) => (
            <li key={g}>
              <span className="swatch"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke={style(g).stroke} strokeWidth="3" strokeDasharray={style(g).dash} /></svg></span>
              {geoName(geos, g, lang)}
              <button type="button" className="chip-x" onClick={() => onRemove(g)} aria-label={t.c.quitarPais(geoName(geos, g, lang))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <ChartActions file="paises" meta={{ title: t.c.c2, subtitle: unit, source: t.share.srcEu, section: "europa" }}
        csv={() => [[t.b.anio, ...shown.map((g) => (metric === "diff" ? t.c.difEsUe : geoName(geos, g, lang)))], ...years.map((yy) => [yy, ...shown.map((g) => val(g, yy))])]} />
    </div>
  );
}
