import { useMemo } from "react";
import type { Category } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar, divisionOf, shortName } from "../lib/cofog";
import { fmtMetric } from "../lib/fmtMetric";
import { num } from "../lib/format";
import { useWidth } from "../lib/hooks";
import type { MetricId, SpainSeries } from "../lib/metrics";
import { ContextLayer, Tip, ctxTop, ValueAxis, YearAxis, axisFmt, linear, niceMax, niceTicks, useYearHover, type ContextShow } from "./charts";
import { ChartActions } from "./ChartActions";

export type TrajMetric = MetricId | "index";

/** Patrón de trazo por posición dentro de la misma división (para distinguir grupos sin depender del color). */
const DASHES = ["", "6 4", "2 3", "10 3 2 3"];

export function Trajectories({ s, cats, codes, metric, base, ctx, unit, onRemove }: {
  s: SpainSeries; cats: Category[]; codes: string[]; metric: TrajMetric; base: number; ctx: ContextShow; unit: string;
  onRemove: (c: string) => void;
}) {
  const t = useT(), lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const narrow = width < 600;
  const years = s.years;
  const label = (c: string) => (c === "TOTAL" ? t.b.total : shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c));
  const val = (c: string, y: number) => {
    if (metric === "index") { const b = s.value(c, base, "real"), v = s.value(c, y, "real"); return b && v != null ? (100 * v) / b : null; }
    return s.value(c, y, metric);
  };
  const series = useMemo(() => codes.map((c) => ({ c, pts: years.map((y) => ({ y, v: val(c, y) })).filter((p) => p.v != null) as { y: number; v: number }[] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [codes, metric, base, s]);
  const dash = (c: string) => {
    const d = divisionOf(c);
    const same = codes.filter((x) => divisionOf(x) === d);
    return DASHES[same.indexOf(c) % DASHES.length];
  };
  const color = (c: string) => colorVar(c);

  const W = Math.max(width, 300), H = narrow ? 300 : 360;
  const labW = narrow ? 0 : 150;
  const m = { t: 30 + ctxTop(ctx), r: 12 + labW, b: 28, l: narrow ? 40 : 52 };
  const x = linear([years[0], years[years.length - 1] + 1], [m.l, W - m.r]);
  const all = series.flatMap((d) => d.pts.map((p) => p.v));
  const lo = metric === "index" ? Math.min(100, ...all) : 0;
  const hi = Math.max(...all, metric === "index" ? 100 : 0.0001);
  const yMin = metric === "index" ? Math.floor(lo / 20) * 20 : 0;
  const yMax = metric === "index" ? Math.ceil(hi / 20) * 20 : niceMax(hi);
  const y = linear([yMin, yMax], [H - m.b, m.t]);
  const ticks = niceTicks(yMin, yMax, narrow ? 4 : 5);
  const { hy, handlers, onKey } = useYearHover(years);
  const fmt = (v: number | null) => (metric === "index" ? (v == null ? "–" : num(v, lang, 0)) : fmtMetric(v, metric, lang));

  // Etiquetas directas al final de cada línea, separadas para que no se pisen.
  const ends = series.filter((d) => d.pts.length).map((d) => ({ c: d.c, y: y(d.pts[d.pts.length - 1].v) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;

  const line = (pts: { y: number; v: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.y + 0.5).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
  const lastFirm = years.filter((yy) => !s.isProvisional(yy)).pop()!;

  return (
    <div className="traj" ref={ref} data-chart="trayectorias">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={`${t.b.b2} (${unit})`} tabIndex={0} onKeyDown={onKey}>
        <ContextLayer x={x} top={m.t} bottom={H - m.b} show={ctx} years={[years[0], years[years.length - 1]]} />
        <ValueAxis y={y} x0={m.l} x1={W - m.r} ticks={ticks} fmt={metric === "index" ? (v) => num(v, lang) : axisFmt(metric, lang)} />
        {metric === "index" && <line x1={m.l} x2={W - m.r} y1={y(100)} y2={y(100)} className="ref100" />}
        {metric === "index" && <circle cx={x(base + 0.5)} cy={y(100)} r={4} className="base-dot" />}
        {series.map((d) => {
          const firm = d.pts.filter((p) => p.y <= lastFirm);
          const prov = d.pts.filter((p) => p.y >= lastFirm);
          return (
            <g key={d.c}>
              <path d={line(firm)} className="tline" stroke={color(d.c)} strokeDasharray={dash(d.c)} strokeWidth={d.c === "TOTAL" ? 3 : 2.2} />
              {prov.length > 1 && <path d={line(prov)} className="tline prov" stroke={color(d.c)} strokeWidth={2} />}
            </g>
          );
        })}
        {!narrow && ends.map((e) => (
          <text key={e.c} x={W - m.r + 8} y={e.y + 4} className="end-lbl" fill={color(e.c)}>{trim(label(e.c), 20)}</text>
        ))}
        <ContextLayer x={x} top={m.t} bottom={H - m.b} show={ctx} years={[years[0], years[years.length - 1]]} part="labels" />
        <YearAxis x={x} y0={H - m.b} years={[years[0], years[years.length - 1]]} narrow={narrow} />
        <text x={m.l} y={m.t - ctxTop(ctx) - 14} className="axis-unit">{unit}</text>
        {hy != null && <line x1={x(hy + 0.5)} x2={x(hy + 0.5)} y1={m.t} y2={H - m.b} className="cross" />}
        {hy != null && series.map((d) => { const p = d.pts.find((q) => q.y === hy); return p ? <circle key={d.c} cx={x(hy + 0.5)} cy={y(p.v)} r={3.5} fill={color(d.c)} className="hover-dot" /> : null; })}
        <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} fill="transparent" {...handlers(x)} />
        {hy != null && (
          <Tip x={x(hy + 0.5)} y={m.t} w={narrow ? 190 : 220} left={x(hy + 0.5) > (W - labW) / 2}
            title={`${hy}${s.isProvisional(hy) ? ` (${t.provisional})` : ""}`}
            rows={series.map((d) => ({ k: trim(label(d.c), narrow ? 16 : 20), v: fmt(d.pts.find((p) => p.y === hy)?.v ?? null), c: color(d.c) }))} />
        )}
      </svg>
      <ul className="series-chips">
        {codes.map((c) => (
          <li key={c}>
            <span className="swatch"><svg width="22" height="8" aria-hidden="true"><line x1="1" x2="21" y1="4" y2="4" stroke={color(c)} strokeWidth="3" strokeDasharray={dash(c)} /></svg></span>
            {label(c)}
            <button type="button" className="chip-x" onClick={() => onRemove(c)} aria-label={t.b.quitar(label(c))}>×</button>
          </li>
        ))}
      </ul>
      <ChartActions file="trayectorias" meta={{ title: t.b.b2, subtitle: unit, source: t.share.srcEs, section: "cambio" }}
        csv={() => [[t.b.anio, ...codes.map(label)], ...years.map((yy) => [yy, ...codes.map((c) => val(c, yy))])]} />
    </div>
  );
}

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
