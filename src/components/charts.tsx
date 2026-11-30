import { useId, useState } from "react";
import { useLang, useT } from "../i18n";
import { num } from "../lib/format";
import { EVENTS, PARTY_COLOR, TERMS, TRANSITION_YEARS, eventLabel, termLabel, yearPos } from "../lib/timeline";

export type Scale = ((v: number) => number) & { domain: [number, number]; range: [number, number] };
export function linear(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain, [r0, r1] = range;
  const f = ((v: number) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0)) as Scale;
  f.domain = domain; f.range = range;
  return f;
}

/** Marcas «redondas» para un eje. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v / step) * step);
  return out;
}
export const niceMax = (max: number, count = 5) => { const t = niceTicks(0, max, count); const last = t[t.length - 1]; return last >= max ? last : last + (t[1] - t[0]); };

export interface Frame { w: number; h: number; m: { t: number; r: number; b: number; l: number } }
export const inner = (f: Frame) => ({ iw: f.w - f.m.l - f.m.r, ih: f.h - f.m.t - f.m.b });

/** Eje X de años (los puntos anuales se dibujan a mitad de año: x(y + 0,5)). */
export function YearAxis({ x, y0, years, narrow }: { x: Scale; y0: number; years: [number, number]; narrow?: boolean }) {
  const step = narrow ? 10 : 5;
  const ticks: number[] = [];
  for (let y = Math.ceil(years[0] / step) * step; y <= years[1]; y += step) ticks.push(y);
  if (ticks[0] !== years[0] && ticks[0] - years[0] > step / 2) ticks.unshift(years[0]);
  return (
    <g className="axis x" aria-hidden="true">
      <line x1={x.range[0]} x2={x.range[1]} y1={y0} y2={y0} />
      {ticks.map((t) => (
        <g key={t} transform={`translate(${x(t + 0.5)} ${y0})`}><line y2={5} /><text y={18} textAnchor="middle">{t}</text></g>
      ))}
    </g>
  );
}

export function ValueAxis({ y, x0, x1, ticks, fmt }: { y: Scale; x0: number; x1: number; ticks: number[]; fmt: (v: number) => string }) {
  return (
    <g className="axis y" aria-hidden="true">
      {ticks.map((t) => (
        <g key={t} transform={`translate(0 ${y(t)})`}>
          <line className={t === 0 ? "zero" : "grid"} x1={x0} x2={x1} />
          <text x={x0 - 6} dy="0.32em" textAnchor="end">{fmt(t)}</text>
        </g>
      ))}
    </g>
  );
}

export interface ContextShow { gov: boolean; ev: boolean }

/** Espacio superior que necesitan las etiquetas de contexto. */
export const ctxTop = (show: ContextShow) => (show.gov ? 18 : 0) + (show.ev ? 32 : 0);

/** Bandas de presidentes y acontecimientos (opcionales, desactivadas por defecto).
 *  part="bands" se dibuja bajo los datos; part="labels", encima, en la franja reservada sobre el gráfico. */
export function ContextLayer({ x, top, bottom, show, years, part = "bands" }: { x: Scale; top: number; bottom: number; show: ContextShow; years: [number, number]; part?: "bands" | "labels" }) {
  const lang = useLang();
  const pid = useId().replace(/:/g, "");
  const lo = years[0], hi = years[1] + 1;
  const clip = (a: number, b: number) => [Math.max(lo, a), Math.min(hi, b)] as const;
  const bandTop = top - ctxTop(show);
  const evRow = (i: number) => bandTop + 12 + (i % 2) * 15;
  const govY = top - 5;
  if (part === "labels") {
    return (
      <g className="ctx" aria-hidden="true">
        {show.gov && TERMS.map((t) => {
          const [a, b] = clip(yearPos(t.start), t.end ? yearPos(t.end) : hi);
          const w = x(b) - x(a);
          if (w < 48) return null; // tramos muy cortos: sin etiqueta para no solaparse
          return <text key={t.id} x={x(a) + 4} y={govY} className="term-lbl">{w > 110 ? termLabel(t) : t.name.split(" ").pop()}</text>;
        })}
        {show.ev && EVENTS.map((e, i) => {
          const [a, b] = clip(yearPos(e.start), yearPos(e.end));
          if (b <= a) return null;
          return (
            <g key={e.id}>
              <line x1={x(a)} x2={x(b)} y1={evRow(i) + 3} y2={evRow(i) + 3} className="event-line" />
              <text x={x(a)} y={evRow(i)} className="event-lbl">{eventLabel(e, lang)}</text>
            </g>
          );
        })}
      </g>
    );
  }
  return (
    <g className="ctx" aria-hidden="true">
      <defs>
        <pattern id={`hatch${pid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" className="hatch" />
        </pattern>
      </defs>
      {show.gov && TERMS.map((t) => {
        const [a, b] = clip(yearPos(t.start), t.end ? yearPos(t.end) : hi);
        if (b <= a) return null;
        return <rect key={t.id} x={x(a)} y={top - (show.gov ? 18 : 0)} width={x(b) - x(a)} height={bottom - top + (show.gov ? 18 : 0)} className="term" fill={PARTY_COLOR[t.party] ?? "var(--ink)"} />;
      })}
      {show.gov && TRANSITION_YEARS.filter((yy) => yy >= lo && yy < hi).map((yy) => (
        <rect key={yy} x={x(yy)} y={top} width={x(yy + 1) - x(yy)} height={bottom - top} fill={`url(#hatch${pid})`} />
      ))}
      {show.ev && EVENTS.map((e) => {
        const [a, b] = clip(yearPos(e.start), yearPos(e.end));
        if (b <= a) return null;
        return <rect key={e.id} x={x(a)} y={top} width={x(b) - x(a)} height={bottom - top} className="event" />;
      })}
    </g>
  );
}

export function ContextToggles({ show, onChange }: { show: ContextShow; onChange: (s: ContextShow) => void }) {
  const t = useT();
  return (
    <div className="ctl ctx-toggles" role="group" aria-label={t.b.contexto}>
      <span className="ctl-label">{t.b.contexto}</span>
      <label className="check"><input type="checkbox" checked={show.gov} onChange={(e) => onChange({ ...show, gov: e.target.checked })} /> {t.b.gobiernos}</label>
      <label className="check"><input type="checkbox" checked={show.ev} onChange={(e) => onChange({ ...show, ev: e.target.checked })} /> {t.b.eventos}</label>
    </div>
  );
}

/** Capa de interacción: ratón, táctil y teclado (flechas) sobre los años. */
export function useYearHover(years: number[]) {
  const [hy, setHy] = useState<number | null>(null);
  const handlers = (x: Scale) => ({
    onPointerMove: (e: React.PointerEvent<SVGRectElement>) => {
      const svg = e.currentTarget.ownerSVGElement!;
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
      const yr = Math.floor(x.domain[0] + ((p.x - x.range[0]) / (x.range[1] - x.range[0])) * (x.domain[1] - x.domain[0]));
      setHy(years.includes(yr) ? yr : null);
    },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") setHy(null); },
  });
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Escape") return;
    e.preventDefault();
    if (e.key === "Escape") { setHy(null); return; }
    const i = hy == null ? years.length - 1 : years.indexOf(hy) + (e.key === "ArrowRight" ? 1 : -1);
    setHy(years[Math.max(0, Math.min(years.length - 1, i))]);
  };
  return { hy, setHy, handlers, onKey };
}

/** Recuadro con los valores del año señalado. */
export function Tip({ x, y, w, title, rows, left }: { x: number; y: number; w: number; title: string; rows: { k: string; v: string; c?: string; strong?: boolean }[]; left?: boolean }) {
  const lh = 17, h = 26 + rows.length * lh;
  const tx = left ? x - w - 12 : x + 12;
  return (
    <g className="tip" transform={`translate(${tx} ${y})`} pointerEvents="none">
      <rect width={w} height={h} rx={8} />
      <text x={10} y={18} className="tip-t">{title}</text>
      {rows.map((r, i) => (
        <g key={i} transform={`translate(10 ${36 + i * lh})`}>
          {r.c && <rect y={-9} width={8} height={8} rx={2} fill={r.c} />}
          <text x={r.c ? 14 : 0} className={r.strong ? "tip-k strong" : "tip-k"}>{r.k}</text>
          <text x={w - 20} textAnchor="end" className={r.strong ? "tip-v strong" : "tip-v"}>{r.v}</text>
        </g>
      ))}
    </g>
  );
}

/** Formato compacto de ejes según la métrica. */
export function axisFmt(m: string, lang: "es" | "en") {
  return (v: number) => {
    if (m === "real" || m === "nominal") return num(v / 1000, lang);
    if (m === "pct_gdp" || m === "pct_total") return `${num(v, lang, v % 1 ? 1 : 0)}${lang === "es" ? " %" : "%"}`;
    return num(v, lang);
  };
}
