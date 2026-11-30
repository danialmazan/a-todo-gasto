import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Context, CoreData, Europe } from "../data";
import { useLazy } from "../data";
import { useLang, useT } from "../i18n";
import { colorVar, shortName } from "../lib/cofog";
import { caveatFor, GENERAL_CAVEAT } from "../lib/caveats";
import { PAIRINGS, unitOf } from "../lib/context";
import { AGG, EuropeSeries } from "../lib/europe";
import { usePlayback } from "../lib/hooks";
import { useParam } from "../lib/url";
import { CatLink, RichText } from "./CatModal";
import { insightContext } from "../lib/insights";
import { Scatter, type ScatterMetric } from "./Scatter";
import { Seg, YearControl } from "./ui";

const D_METRICS: ScatterMetric[] = ["pct_gdp", "pps_pc"];

function useNear<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (location.hash === "#contexto" || /[?&](dcat|ind)=/.test(location.search)) { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return [ref, near];
}

/** Sección D · El contexto importa */
export function ContextSection({ data }: { data: CoreData }) {
  const t = useT(), lang = useLang();
  const meta = data.meta, cats = meta.categories;
  const [ref, near] = useNear<HTMLElement>();
  const eu = useLazy<Europe>("europe.json", near);
  const groups = useLazy<Europe>("europe_groups.json", near);
  const ctx = useLazy<Context>("context.json", near);
  const s = useMemo(() => {
    if (!eu || !groups) return null;
    const geos: Europe["geos"] = {};
    for (const [g, d] of Object.entries(eu.geos)) geos[g] = { ...d, nominal: { ...d.nominal, ...(groups.geos[g]?.nominal ?? {}) } };
    return new EuropeSeries({ years: eu.years, geos }, meta.geos);
  }, [eu, groups, meta.geos]);

  const codes = useMemo(() => new Set(cats.map((c) => c.code)), [cats]);
  const [code, setCode] = useParam("dcat", "GF1002", useCallback((v: string) => (codes.has(v) ? v : null), [codes]));
  const suggested = PAIRINGS.find((p) => p.code === code)?.indicators ?? [];
  const indIds = ctx ? Object.keys(ctx.indicators) : [];
  const [ind, setInd] = useParam("ind", "pop65", useCallback((v: string) => (/^[a-z0-9_]+$/.test(v) ? v : null), []));
  const [metric, setMetric] = useParam<ScatterMetric>("dm", "pct_gdp", useCallback((v: string) => (D_METRICS.includes(v as ScatterMetric) ? (v as ScatterMetric) : null), []));
  const [trendStr, setTrend] = useParam("tend", "0", useCallback((v: string) => (v === "0" || v === "1" ? v : null), []));
  const geoCodes = useMemo(() => new Set(meta.geos.map((g) => g.code)), [meta.geos]);
  const [trailStr, setTrailStr] = useParam("rastro", "ES", useCallback((v: string) => (v.split(",").every((g) => geoCodes.has(g)) ? v : null), [geoCodes]));
  const trails = trailStr.split(",").filter(Boolean);
  const toggleTrail = (g: string) => setTrailStr((trails.includes(g) ? trails.filter((x) => x !== g) : [...trails, g]).join(","));

  // Años con datos suficientes (≥ 10 países con ambas variables).
  const years = useMemo(() => {
    if (!s || !ctx || !ctx.indicators[ind]) return [];
    const vals = ctx.indicators[ind].values;
    return s.years.filter((y) => {
      const i = ctx.years.indexOf(y);
      const n = meta.geos.filter((g) => g.code !== AGG && vals[g.code]?.[i] != null && s.value(g.code, code, y, metric) != null).length;
      return n >= 10;
    });
  }, [s, ctx, ind, code, metric, meta.geos]);
  const ref0 = Math.min(meta.europe.reference_year, years[years.length - 1] ?? meta.europe.reference_year);
  const [yearStr, setYearStr] = useParam("danio", String(ref0), useCallback((v: string) => (/^\d{4}$/.test(v) ? v : null), []));
  const year = years.includes(Number(yearStr)) ? Number(yearStr) : ref0;
  const setYear = useCallback((y: number) => setYearStr(String(y)), [setYearStr]);
  const [playing, togglePlay] = usePlayback(years, year, setYear, 700);

  const label = (c: string) => (c === "TOTAL" ? t.c.total : shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c));
  const pickPair = (c: string, i: string) => { setCode(c); setInd(i); };
  const caveat = caveatFor(code);
  const indInfo = ctx?.indicators[ind];
  const xLabel = indInfo ? `${indInfo[lang]} (${unitOf(indInfo.unit, lang)})` : ind;
  const yLabel = `${label(code)} (${metric === "pct_gdp" ? (lang === "es" ? "% del PIB" : "% of GDP") : t.m.pps_pc.short})`;

  return (
    <section id="contexto" className="chapter" aria-labelledby="contexto-h" ref={ref}>
      <h2 id="contexto-h" className="display">{t.sec.contexto.titulo}</h2>
      <p className="lede">{t.d.intro}</p>
      {!s || !ctx ? <p className="status">{t.c.cargando}</p> : <>
        {/* Selección lado a lado: qué gasto (eje vertical) frente a qué indicador (eje horizontal). */}
        <div className="pickers">
          <div className="picker" style={{ ["--cat" as string]: colorVar(code) }}>
            <span className="axis-tag">↑ {t.d.ejeY}</span>
            <label className="picker-h" htmlFor="d-gasto">{t.d.gasto}</label>
            <select id="d-gasto" className="big" value={code} onChange={(e) => setCode(e.target.value)}>
              <option value="TOTAL">{t.c.total}</option>
              {cats.filter((c) => c.level === 1).map((d) => (
                <optgroup key={d.code} label={label(d.code)}>
                  <option value={d.code}>{label(d.code)}</option>
                  {cats.filter((c) => c.parent === d.code).map((c) => <option key={c.code} value={c.code}>· {c[lang]}</option>)}
                </optgroup>
              ))}
            </select>
            <div className="chips" role="group" aria-label={t.d.sugGasto}>
              {PAIRINGS.map((p) => (
                <button key={p.code} type="button" className="chip" aria-pressed={code === p.code}
                  onClick={() => pickPair(p.code, p.indicators.includes(ind) ? ind : p.indicators[0])}>{label(p.code)}</button>
              ))}
            </div>
          </div>
          <span className="picker-vs" aria-hidden="true">{t.d.frenteA}</span>
          <div className="picker">
            <span className="axis-tag">{t.d.ejeX} →</span>
            <label className="picker-h" htmlFor="d-ind">{t.d.indicador}</label>
            <select id="d-ind" className="big" value={ind} onChange={(e) => setInd(e.target.value)}>
              {suggested.length > 0 && <optgroup label={t.d.sugInd}>{suggested.map((i) => <option key={i} value={i}>{ctx.indicators[i]?.[lang]}</option>)}</optgroup>}
              <optgroup label={t.d.otros}>{indIds.filter((i) => !suggested.includes(i)).map((i) => <option key={i} value={i}>{ctx.indicators[i][lang]}</option>)}</optgroup>
            </select>
            {suggested.length > 0 && (
              <div className="chips" role="group" aria-label={t.d.sugInd}>
                {suggested.map((i) => (
                  <button key={i} type="button" className="chip" aria-pressed={ind === i} onClick={() => setInd(i)}>{ctx.indicators[i]?.[lang]}</button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="controls">
          {years.length > 1 && <YearControl years={years} year={year} onChange={setYear} playing={playing} onToggle={togglePlay} />}
          <Seg label={t.a.metrica} value={metric} onChange={setMetric} options={D_METRICS.map((m) => ({ id: m, label: t.m[m].short }))} />
          <label className="check"><input type="checkbox" checked={trendStr === "1"} onChange={(e) => setTrend(e.target.checked ? "1" : "0")} /> {t.d.verTendencia}</label>
        </div>
        <p className="sub-lede">{t.d.trayectorias}</p>
        {years.length > 0 && <p className="insight" aria-live="polite"><RichText text={insightContext(s, ctx, cats, code, ind, year, lang)} /></p>}
        {years.length === 0 ? <p className="note">{t.c.sinDato(label(code))}</p> : (
          <Scatter s={s} ctx={ctx} geos={meta.geos} code={code} ind={ind} year={year} years={years} metric={metric}
            sized trend={trendStr === "1"} trails={trails} xLabel={xLabel} yLabel={yLabel} onToggle={toggleTrail} />
        )}
        {metric === "pps_pc" && <p className="note">{t.c.pps}</p>}
        <aside className="caveats" aria-labelledby="caveats-h">
          <h3 id="caveats-h">{t.d.caveatsT}</h3>
          {caveat && <p><strong><CatLink code={code}>{label(code)}</CatLink>.</strong> {caveat[lang]}</p>}
          <p>{GENERAL_CAVEAT[lang]}</p>
        </aside>
        <p className="note">{t.d.fuente}</p>
      </>}
    </section>
  );
}
