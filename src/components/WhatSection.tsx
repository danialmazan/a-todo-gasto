import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CoreData } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, divisionOf } from "../lib/cofog";
import type { ViewMetric } from "../lib/fmtMetric";
import { useHeight, useMedia, usePlayback, useReducedMotion, useTween } from "../lib/hooks";
import { SpainSeries } from "../lib/metrics";
import { groupSmall, type FlowItem } from "../lib/sankey";
import { useParam } from "../lib/url";
import { RichText } from "./CatModal";
import { insightWhat } from "../lib/insights";
import { CategoryCard } from "./CategoryCard";
import { Hundred } from "./Hundred";
import { Sankey } from "./Sankey";
import { ChartActions } from "./ChartActions";
import { METRICS } from "../lib/metrics";
import { ProvisionalTag, Seg, YearControl } from "./ui";

const VIEW_METRICS: ViewMetric[] = ["real", "pct_gdp", "real_pc", "c100"];

/** Sección A · ¿En qué gastamos? */
export function WhatSection({ data }: { data: CoreData }) {
  const t = useT(), lang = useLang();
  const reduce = useReducedMotion();
  const wide = useMedia("(min-width: 600px)");
  const side = useMedia("(min-width: 1024px)"); // ficha al lado del gráfico
  // En escritorio, el Sankey ocupa el mismo alto que la ficha: alto de la ficha − resto de la columna del gráfico.
  const [cardRef, cardH] = useHeight<HTMLDivElement>();
  const figRef = useRef<HTMLElement>(null);
  const [extra, setExtra] = useState(140);
  useLayoutEffect(() => {
    const fig = figRef.current, svg = fig?.querySelector("svg.sankey");
    if (!fig || !svg) return;
    const e = fig.getBoundingClientRect().height - svg.getBoundingClientRect().height;
    if (Math.abs(e - extra) > 2) setExtra(e);
  });
  const sankeyH = side && cardH ? Math.max(500, cardH - extra - 28) : 500;
  const s = useMemo(() => new SpainSeries(data.spain), [data]);
  const base = data.meta.base_year;
  const codes = useMemo(() => new Set(data.meta.categories.map((c) => c.code)), [data]);
  const labels = useMemo(() => Object.fromEntries(data.meta.categories.map((c) => [c.code, c[lang]])), [data, lang]);

  // Estado compartible en la URL: ?anio=2019&m=pct_gdp&cat=GF1002
  const parseYear = useCallback((v: string) => (s.years.includes(Number(v)) ? v : null), [s]);
  const [yearStr, setYearStr] = useParam("anio", String(s.last), parseYear);
  const year = Number(yearStr);
  const setYear = useCallback((y: number) => setYearStr(String(y)), [setYearStr]);
  const parseMetric = useCallback((v: string) => (VIEW_METRICS.includes(v as ViewMetric) ? (v as ViewMetric) : null), []);
  const [metric, setMetric] = useParam<ViewMetric>("m", "real", parseMetric);
  const parseCat = useCallback((v: string) => (codes.has(v) && v !== "TOTAL" ? v : null), [codes]);
  const [cat, setCat] = useParam<string>("cat", "", parseCat);
  const [playing, togglePlay] = usePlayback(s.years, year, setYear, reduce ? 1200 : 900);

  const open = cat ? divisionOf(cat) : null;

  // Orden fijo (del último año, de mayor a menor) para que la animación entre años sea estable.
  const order = useMemo(() => [...DIVISIONS].sort((a, b) => (s.nominal(b, s.last) ?? 0) - (s.nominal(a, s.last) ?? 0)), [s]);
  const nominal = (c: string) => s.nominal(c, year) ?? 0;
  const total = nominal("TOTAL");
  const share = (c: string) => (c === "OTHERS" && open ? othersValue(open) : nominal(c)) / total;

  const groupsOf = useCallback((div: string): { shown: FlowItem[]; others: FlowItem[] } => {
    const gs = data.meta.categories.filter((c) => c.parent === div).map((c) => ({ code: c.code, value: s.nominal(c.code, year) ?? 0 }));
    return groupSmall(gs);
  }, [data, s, year]);
  function othersValue(div: string) { return groupsOf(div).others.reduce((a, g) => a + g.value, 0); }

  // Altura total según la medida: compara cada año con el máximo de la serie.
  const scaleFor = (m: ViewMetric) => {
    if (m === "c100") return 1;
    const vals = s.years.map((y) => s.value("TOTAL", y, m) ?? 0);
    return (s.value("TOTAL", year, m) ?? 0) / Math.max(...vals);
  };
  const target = [scaleFor(metric), ...order.map((c) => nominal(c))];
  const tw = useTween(target, playing ? 750 : 550, !reduce);
  const items: FlowItem[] = order.map((c, i) => ({ code: c, value: tw[i + 1] }));
  const openGroups = open ? groupsOf(open).shown : [];

  const valueOf = (c: string): number | null => {
    if (metric === "c100") return 100 * share(c);
    if (c === "OTHERS") {
      if (!open) return null;
      const vals = groupsOf(open).others.map((g) => s.value(g.code, year, metric));
      return vals.every((v) => v != null) ? (vals as number[]).reduce((a, b) => a + b, 0) : null;
    }
    return s.value(c, year, metric);
  };
  const select = (c: string) => setCat(cat === c ? "" : c);
  const title = `${lang === "es" ? "Gasto de las Administraciones Públicas" : "General government spending"}, ${year}`;
  const othersLabel = (div: string) => t.a.otros(groupsOf(div).others.length);

  return (
    <section id="en-que" className="chapter" aria-labelledby="en-que-h">
      <h2 id="en-que-h" className="display">{t.sec["en-que"].titulo}</h2>
      <p className="insight" aria-live="polite"><RichText text={insightWhat(s, data.meta.categories, year, lang)} /></p>
      <p className="lede">{wide ? t.a.intro : t.a.introMovil}</p>
      <div className="controls">
        <YearControl years={s.years} year={year} onChange={setYear} playing={playing} onToggle={togglePlay} />
        <Seg label={t.a.metrica} value={metric} onChange={setMetric}
          options={VIEW_METRICS.map((m) => ({ id: m, label: t.m[m].short, title: t.m[m].desc(base) }))} />
      </div>
      <div className="a-grid">
        <figure className="chart" data-chart="en-que" ref={figRef}>
          <figcaption className="chart-title">{title} {s.isProvisional(year) && <ProvisionalTag />}</figcaption>
          {wide ? (
            <Sankey items={items} open={open ? { code: open, groups: openGroups } : null} scale={tw[0]}
              selected={cat || null} metric={metric} labelValue={valueOf} labelOf={(c) => labels[c] ?? c}
              othersLabel={othersLabel} share={share} onSelect={select} onBack={() => setCat("")} title={title} height={sankeyH} />
          ) : (
            <Hundred items={order.map((c) => ({ code: c, value: nominal(c) }))} groupsOf={(d) => groupsOf(d).shown}
              metric={metric} valueOf={valueOf} share={share} labelOf={(c) => labels[c] ?? c} othersLabel={othersLabel}
              selected={cat || null} open={open} onSelect={select} />
          )}
          <ChartActions file="en-que" meta={{ title, subtitle: `${t.m[metric].label}${cat ? ` · ${labels[cat] ?? cat}` : ""}`, source: t.share.srcEs, section: "en-que" }}
            csv={() => [["cofog", lang === "es" ? "función" : "function", ...METRICS], ...data.meta.categories.filter((c) => s.nominal(c.code, year) != null).map((c) => [c.code, c[lang], ...METRICS.map((m) => s.value(c.code, year, m))])]} />
        </figure>
        <div ref={cardRef}><CategoryCard code={cat || "TOTAL"} year={year} s={s} meta={data.meta} onClose={cat ? () => setCat("") : undefined} /></div>
      </div>
    </section>
  );
}
