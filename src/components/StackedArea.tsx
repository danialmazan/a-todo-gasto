import { useMemo } from "react";
import type { Category } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar, shortName } from "../lib/cofog";
import { fmtMetric } from "../lib/fmtMetric";
import { useWidth } from "../lib/hooks";
import type { MetricId, SpainSeries } from "../lib/metrics";
import { ContextLayer, Tip, ctxTop, ValueAxis, YearAxis, axisFmt, linear, niceMax, niceTicks, useYearHover, type ContextShow } from "./charts";
import { CatIcon } from "./ui";
import { ChartActions } from "./ChartActions";


/** Tono de un grupo dentro del color de su división (del más intenso al más claro). */
export const groupShade = (code: string, i: number) => `color-mix(in srgb, ${colorVar(code)} ${100 - i * 11}%, var(--bg))`;

export function StackedArea({ s, cats, metric, expanded, hidden, onToggleHidden, onExpand, onShowAll, ctx, unit }: {
  s: SpainSeries; cats: Category[]; metric: MetricId; expanded: string | null; hidden: string[];
  onToggleHidden: (code: string) => void; onExpand: (code: string | null) => void; onShowAll: () => void;
  ctx: ContextShow; unit: string;
}) {
  const t = useT(), lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const years = s.years;
  const narrow = width < 600;
  const label = (c: string) => shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c);

  // Series: divisiones (la mayor abajo) o grupos de la división desplegada.
  const codes = useMemo(() => {
    const pool = expanded ? cats.filter((c) => c.parent === expanded).map((c) => c.code) : cats.filter((c) => c.level === 1).map((c) => c.code);
    return pool.filter((c) => years.some((y) => (s.nominal(c, y) ?? 0) > 0))
      .sort((a, b) => (s.nominal(b, s.last) ?? 0) - (s.nominal(a, s.last) ?? 0));
  }, [cats, expanded, s, years]);
  const visible = codes.filter((c) => !hidden.includes(c));
  const color = (c: string) => (expanded ? groupShade(c, codes.indexOf(c)) : colorVar(c));

  const stacks = useMemo(() => {
    return years.map((y) => {
      let acc = 0;
      const seg: Record<string, [number, number]> = {};
      for (const c of visible) { const v = s.value(c, y, metric) ?? 0; seg[c] = [acc, acc + v]; acc += v; }
      return { y, seg, total: acc };
    });
  }, [years, visible, s, metric]);

  const W = Math.max(width, 300), H = narrow ? 300 : 380;
  const m = { t: 34 + ctxTop(ctx), r: narrow ? 10 : 16, b: 28, l: narrow ? 40 : 52 };
  const x = linear([years[0], years[years.length - 1] + 1], [m.l, W - m.r]);
  const maxV = Math.max(...stacks.map((d) => d.total), 0.0001);
  const yMax = metric === "pct_total" && !expanded && hidden.length === 0 ? 100 : niceMax(maxV, 5);
  const y = linear([0, yMax], [H - m.b, m.t]);
  const ticks = niceTicks(0, yMax, narrow ? 4 : 5);
  const { hy, handlers, onKey } = useYearHover(years);

  const area = (c: string) => {
    const top = stacks.map((d) => `${x(d.y + 0.5).toFixed(1)},${y(d.seg[c][1]).toFixed(1)}`);
    const bot = stacks.map((d) => `${x(d.y + 0.5).toFixed(1)},${y(d.seg[c][0]).toFixed(1)}`).reverse();
    return `M${top.join("L")}L${bot.join("L")}Z`;
  };
  const provYears = years.filter((yy) => s.isProvisional(yy));
  const hd = hy != null ? stacks.find((d) => d.y === hy) : null;
  const title = `${t.b.b1} (${unit})`;

  return (
    <div className="stacked" ref={ref} data-chart="composicion">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label={title} tabIndex={0} onKeyDown={onKey}>
        <ContextLayer x={x} top={m.t} bottom={H - m.b} show={ctx} years={[years[0], years[years.length - 1]]} />
        <ValueAxis y={y} x0={m.l} x1={W - m.r} ticks={ticks} fmt={axisFmt(metric, lang)} />
        {visible.map((c) => <path key={c} d={area(c)} fill={color(c)} className="area" />)}
        {provYears.length > 0 && (
          <rect x={x(provYears[0])} y={m.t} width={x(provYears[provYears.length - 1] + 1) - x(provYears[0])} height={H - m.b - m.t} className="prov-band" />
        )}
        <ContextLayer x={x} top={m.t} bottom={H - m.b} show={ctx} years={[years[0], years[years.length - 1]]} part="labels" />
        <YearAxis x={x} y0={H - m.b} years={[years[0], years[years.length - 1]]} narrow={narrow} />
        <text x={m.l} y={m.t - ctxTop(ctx) - 14} className="axis-unit">{unit}</text>
        {hd && <line x1={x(hd.y + 0.5)} x2={x(hd.y + 0.5)} y1={m.t} y2={H - m.b} className="cross" />}
        <rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} fill="transparent" {...handlers(x)} />
        {hd && (
          <Tip x={x(hd.y + 0.5)} y={m.t} w={narrow ? 190 : 230} left={x(hd.y + 0.5) > W / 2}
            title={`${hd.y}${s.isProvisional(hd.y) ? ` (${t.provisional})` : ""}`}
            rows={[...visible].reverse().slice(0, 11).map((c) => ({ k: trim(label(c), narrow ? 16 : 22), v: fmtMetric(s.value(c, hd.y, metric), metric, lang), c: color(c) }))
              .concat(visible.length > 1 ? [{ k: t.b.total, v: fmtMetric(hd.total, metric, lang), c: "", strong: true } as never] : [])} />
        )}
      </svg>
      <div className="legend" role="group" aria-label={t.b.b1}>
        {expanded && <button type="button" className="chip back-chip" onClick={() => onExpand(null)}>← {t.b.todas}</button>}
        {codes.map((c) => {
          const off = hidden.includes(c);
          return (
            <span key={c} className={`chip-wrap${off ? " off" : ""}`}>
              <button type="button" className="chip" aria-pressed={!off} onClick={() => onToggleHidden(c)} title={off ? t.b.mostrarTodas : t.b.soloEsta}>
                <i style={{ background: color(c) }} />{!expanded && <span style={{ color: color(c) }}><CatIcon code={c} /></span>}{trim(label(c), 30)}
              </button>
              {!expanded && <button type="button" className="chip-more" onClick={() => onExpand(c)} aria-label={`${t.b.desplegar}: ${label(c)}`} title={t.b.desplegar}>+</button>}
            </span>
          );
        })}
        {hidden.length > 0 && <button type="button" className="chip link" onClick={onShowAll}>{t.b.mostrarTodas} ({t.b.ocultas(hidden.length)})</button>}
      </div>
      <ChartActions file="composicion"
        meta={{ title: `${t.b.b1}${expanded ? `: ${label(expanded)}` : ""}`, subtitle: unit, source: t.share.srcEs, section: "cambio",
          legend: [...visible].reverse().map((c) => ({ label: label(c), color: color(c) })) }}
        csv={() => [[t.b.anio, ...visible.map(label), t.b.total], ...stacks.map((d) => [d.y, ...visible.map((c) => s.value(c, d.y, metric)), d.total])]} />
    </div>
  );
}

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
