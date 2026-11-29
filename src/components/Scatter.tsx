import { useMemo, useState } from "react";
import type { Context, GeoInfo } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar } from "../lib/cofog";
import { ols } from "../lib/context";
import { AGG, type EuropeSeries } from "../lib/europe";
import { num } from "../lib/format";
import { useWidth } from "../lib/hooks";
import { Tip, ValueAxis, linear, niceMax, niceTicks } from "./charts";
import { geoName } from "./Geo";
import { fmtEu } from "./Ranking";
import { ChartActions } from "./ChartActions";


export type ScatterMetric = "pct_gdp" | "pps_pc";

/** D1 · Dispersión: indicador de contexto (x) frente a gasto (y), un punto por país. */
export function Scatter({ s, ctx, geos, code, ind, year, years, metric, sized, trend, trails, xLabel, yLabel, onToggle }: {
  s: EuropeSeries; ctx: Context; geos: GeoInfo[]; code: string; ind: string; year: number; years: number[];
  metric: ScatterMetric; sized: boolean; trend: boolean; trails: string[]; xLabel: string; yLabel: string;
  onToggle: (g: string) => void;
}) {
  const t = useT(), lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const narrow = width < 600;
  const series = ctx.indicators[ind];
  const xv = (g: string, y: number) => { const a = series?.values[g]; const i = ctx.years.indexOf(y); return a && i >= 0 ? a[i] : null; };
  const yv = (g: string, y: number) => s.value(g, code, y, metric);
  const pop = (g: string, y: number) => { const e = s.eu.geos[g]; const i = s.eu.years.indexOf(y); return e && i >= 0 ? e.pop[i] : null; };
  const allGeos = geos.filter((g) => s.has(g.code)).map((g) => g.code);

  // Escalas fijas para todo el periodo: así el movimiento entre años es comparable.
  const ext = useMemo(() => {
    const xs: number[] = [], ys: number[] = [], ps: number[] = [];
    for (const y of years) for (const g of allGeos) {
      const a = xv(g, y), b = yv(g, y), p = pop(g, y);
      if (a != null && b != null) { xs.push(a); ys.push(b); if (p) ps.push(p); }
    }
    return { x: [Math.min(...xs), Math.max(...xs)], y: [0, Math.max(...ys)], p: Math.max(...ps, 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, ctx, code, ind, metric, years]);

  const W = Math.max(width, 300), H = narrow ? 340 : 440;
  const m = { t: 24, r: 18, b: 44, l: narrow ? 44 : 56 };
  // Dominios redondeados hacia fuera: ningún punto (ni recorrido) queda fuera del gráfico.
  const pad = (ext.x[1] - ext.x[0]) * 0.04 || 1;
  const xs0 = niceTicks(ext.x[0] - pad, ext.x[1] + pad, narrow ? 4 : 6);
  const xStep = xs0[1] - xs0[0] || 1;
  const xLo = Math.floor((ext.x[0] - pad) / xStep) * xStep, xHi = Math.ceil((ext.x[1] + pad) / xStep) * xStep;
  const xt = niceTicks(xLo, xHi, narrow ? 4 : 6);
  const x = linear([xLo, xHi], [m.l, W - m.r]);
  const fmtX = (v: number) => num(v, lang, xStep < 1 ? 1 : 0);
  const yHi = niceMax(ext.y[1] * 1.04, 5);
  const yt = niceTicks(0, yHi, 5);
  const y = linear([0, yHi], [H - m.b, m.t]);
  const rMax = narrow ? 18 : 26;
  const radius = (g: string) => { if (!sized) return 6; const p = pop(g, year); return p ? Math.max(3, rMax * Math.sqrt(p / ext.p)) : 4; };

  const pts = allGeos.map((g) => ({ g, x: xv(g, year), y: yv(g, year) }));
  const ok = pts.filter((p) => p.x != null && p.y != null) as { g: string; x: number; y: number }[];
  const missing = pts.filter((p) => p.x == null || p.y == null).map((p) => p.g).filter((g) => g !== AGG);
  const fit = trend ? ols(ok.filter((p) => p.g !== AGG)) : null;
  // Los más grandes debajo para que los pequeños sigan siendo pulsables.
  const order = [...ok].sort((a, b) => radius(b.g) - radius(a.g));
  const hp = hover ? ok.find((p) => p.g === hover) : null;
  const fmtY = (v: number) => fmtEu(v, metric, lang);

  return (
    <div className="scatter" ref={ref} data-chart="contexto" style={{ ["--cat" as string]: colorVar(code) }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="group" aria-label={`${yLabel} / ${xLabel}, ${year}`}>
        <ValueAxis y={y} x0={m.l} x1={W - m.r} ticks={yt} fmt={(v) => (metric === "pct_gdp" ? `${num(v, lang, v % 1 ? 1 : 0)}${lang === "es" ? " %" : "%"}` : num(v, lang))} />
        <g className="axis x" aria-hidden="true">
          <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} />
          {xt.map((v) => <g key={v} transform={`translate(${x(v)} ${H - m.b})`}><line y2={5} /><text y={18} textAnchor="middle">{fmtX(v)}</text></g>)}
        </g>
        <text x={W - m.r} y={H - 6} textAnchor="end" className="axis-unit">{xLabel} →</text>
        <text x={m.l} y={12} className="axis-unit">↑ {yLabel}</text>
        {fit && (
          <g className="trend" aria-hidden="true">
            <line x1={x(xLo)} x2={x(xHi)} y1={y(fit.a + fit.b * xLo)} y2={y(fit.a + fit.b * xHi)} />
          </g>
        )}
        {trails.map((g) => {
          const tp = years.filter((yy) => yy <= year).map((yy) => ({ yy, a: xv(g, yy), b: yv(g, yy) })).filter((p) => p.a != null && p.b != null) as { yy: number; a: number; b: number }[];
          if (tp.length < 2) return null;
          return <path key={g} className={`trail${g === "ES" ? " es" : ""}`} d={tp.map((p, i) => `${i ? "L" : "M"}${x(p.a).toFixed(1)} ${y(p.b).toFixed(1)}`).join("")} />;
        })}
        {order.map((p) => {
          const isEs = p.g === "ES", isAgg = p.g === AGG, sel = trails.includes(p.g);
          const r = isAgg ? 7 : radius(p.g);
          const gi = geos.find((x) => x.code === p.g);
          return (
            <g key={p.g} className={`dot${isEs ? " es" : ""}${isAgg ? " agg" : ""}${sel ? " sel" : ""}`}
              style={{ transform: `translate(${x(p.x)}px, ${y(p.y)}px)` }}
              tabIndex={isAgg ? -1 : 0} role={isAgg ? undefined : "button"} aria-pressed={isAgg ? undefined : sel}
              aria-label={`${geoName(geos, p.g, lang)}: ${xLabel} ${fmtX(p.x)}, ${yLabel} ${fmtY(p.y)}`}
              onMouseEnter={() => setHover(p.g)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.g)} onBlur={() => setHover(null)}
              onClick={() => !isAgg && onToggle(p.g)}
              onKeyDown={(e) => { if (!isAgg && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onToggle(p.g); } }}>
              <circle r={r} />
              {(isEs || isAgg || sel || !narrow) && (
                <text x={r + 3} y={4} className="dot-lbl">{isEs || sel || isAgg ? geoName(geos, p.g, lang) : gi?.iso2 ?? p.g}</text>
              )}
            </g>
          );
        })}
        {hp && (
          <Tip x={x(hp.x)} y={Math.max(m.t, y(hp.y) - 30)} w={200} left={x(hp.x) > W / 2} title={geoName(geos, hp.g, lang)}
            rows={[{ k: trim(yLabel, 18), v: fmtY(hp.y) }, { k: trim(xLabel, 18), v: fmtX(hp.x) }]} />
        )}
      </svg>
      {fit && <p className="note">{t.d.tendencia(num(fit.r2, lang, 2), fit.n)}</p>}
      {missing.length > 0 && <p className="note">{t.c.sinDato(missing.map((g) => geoName(geos, g, lang)).join(", "))}</p>}
      <ChartActions file="contexto" meta={{ title: `${yLabel} / ${xLabel}`, subtitle: String(year), source: t.share.srcCtx, section: "contexto" }}
        csv={() => [[t.c.pais, xLabel, yLabel, lang === "es" ? "Población" : "Population"], ...ok.map((p) => [geoName(geos, p.g, lang), p.x, p.y, pop(p.g, year)])]} />
    </div>
  );
}

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
