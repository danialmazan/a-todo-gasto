import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CoreData, Europe } from "../data";
import { useLazy } from "../data";
import { fmtDate, useLang, useT } from "../i18n";
import { colorVar, divisionOf, shortName } from "../lib/cofog";
import { AGG, EuropeSeries } from "../lib/europe";
import { usePlayback } from "../lib/hooks";
import { useParam } from "../lib/url";
import { CatLink, RichText } from "./CatModal";
import { insightEurope } from "../lib/insights";
import { CountryLines, type LineMetric } from "./CountryLines";
import { geoName } from "./Geo";
import { Heatmap } from "./Heatmap";
import { PairBars } from "./PairBars";
import { Ranking, type DiffRef } from "./Ranking";
import { Seg, YearControl } from "./ui";

const C_METRICS = ["pct_gdp", "pps_pc", "pct_total"] as const;
type CMetric = (typeof C_METRICS)[number];
const LINE_METRICS: LineMetric[] = ["pct_gdp", "pps_pc", "index", "diff"];
const DIFFS: DiffRef[] = ["none", "ES", AGG];
const DEFAULT_COUNTRIES = `ES,${AGG},DE,FR,IT,PT`;

/** Empieza a cargar cuando la sección está a menos de ~1 pantalla. */
function useNear<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (location.hash === "#europa" || /[?&](pais|cm|ccat)=/.test(location.search)) { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return [ref, near];
}

/** Une divisiones y grupos en un único objeto (los grupos solo se cargan si hacen falta). */
function merge(a: Europe, b?: Europe): Europe {
  if (!b) return a;
  const geos: Europe["geos"] = {};
  for (const [g, d] of Object.entries(a.geos)) geos[g] = { ...d, nominal: { ...d.nominal, ...(b.geos[g]?.nominal ?? {}) } };
  return { years: a.years, geos };
}

/** Sección C · España frente a Europa */
export function EuropeSection({ data }: { data: CoreData }) {
  const t = useT(), lang = useLang();
  const meta = data.meta;
  const cats = meta.categories;
  const [ref, near] = useNear<HTMLElement>();
  const codes = useMemo(() => new Set(cats.map((c) => c.code)), [cats]);
  const [code, setCode] = useParam("ccat", "TOTAL", useCallback((v: string) => (codes.has(v) ? v : null), [codes]));
  const isGroup = code.length === 6;
  const eu = useLazy<Europe>("europe.json", near);
  const groups = useLazy<Europe>("europe_groups.json", near && isGroup);
  const s = useMemo(() => (eu ? new EuropeSeries(merge(eu, groups), meta.geos) : null), [eu, groups, meta.geos]);

  const ref0 = meta.europe.reference_year;
  const years = useMemo(() => (s ? s.years.filter((y) => y <= ref0) : [ref0]), [s, ref0]);
  const [yearStr, setYearStr] = useParam("canio", String(ref0), useCallback((v: string) => (years.includes(Number(v)) ? v : null), [years]));
  const year = Number(yearStr);
  const setYear = useCallback((y: number) => setYearStr(String(y)), [setYearStr]);
  const [playing, togglePlay] = usePlayback(years, year, setYear, 800);
  const [metric, setMetric] = useParam<CMetric>("cm", "pct_gdp", useCallback((v: string) => (C_METRICS.includes(v as CMetric) ? (v as CMetric) : null), []));
  const [diff, setDiff] = useParam<DiffRef>("cdif", "none", useCallback((v: string) => (DIFFS.includes(v as DiffRef) ? (v as DiffRef) : null), []));
  // Controles propios del mapa de calor (independientes del ranking).
  const [hm, setHm] = useParam<CMetric>("hm", "pct_gdp", useCallback((v: string) => (C_METRICS.includes(v as CMetric) ? (v as CMetric) : null), []));
  const [hdif, setHdif] = useParam<DiffRef>("hdif", "none", useCallback((v: string) => (DIFFS.includes(v as DiffRef) ? (v as DiffRef) : null), []));
  const geoCodes = useMemo(() => new Set(meta.geos.map((g) => g.code)), [meta.geos]);
  const [paisStr, setPaisStr] = useParam("pais", DEFAULT_COUNTRIES, useCallback((v: string) => (v.split(",").every((g) => geoCodes.has(g)) ? v : null), [geoCodes]));
  const countries = paisStr.split(",").filter(Boolean);
  const toggleCountry = (g: string) => setPaisStr((countries.includes(g) ? countries.filter((x) => x !== g) : [...countries, g]).join(",") || "ES");
  const [lineM, setLineM] = useParam<LineMetric>("cl", "pct_gdp", useCallback((v: string) => (LINE_METRICS.includes(v as LineMetric) ? (v as LineMetric) : null), []));
  const [baseStr, setBaseStr] = useParam("cbase", "2010", useCallback((v: string) => (/^\d{4}$/.test(v) ? v : null), []));
  const [partner, setPartner] = useParam("socio", AGG, useCallback((v: string) => (geoCodes.has(v) && v !== "ES" ? v : null), [geoCodes]));
  const [c3m, setC3m] = useParam<CMetric>("c3", "pct_gdp", useCallback((v: string) => (C_METRICS.includes(v as CMetric) ? (v as CMetric) : null), []));

  const label = (c: string) => (c === "TOTAL" ? t.c.total : shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c));
  const divisions = cats.filter((c) => c.level === 1);
  const mOpts = C_METRICS.map((m) => ({ id: m, label: t.m[m].short, title: (t.m[m].desc as (b: number) => string)(meta.base_year) }));
  const yLabel = `${year}`;
  const diffOpts = [{ id: "none" as DiffRef, label: t.c.ninguna }, { id: "ES" as DiffRef, label: t.c.vsEs }, { id: AGG as DiffRef, label: t.c.vsEu }];

  return (
    <section id="europa" className="chapter" aria-labelledby="europa-h" ref={ref} style={{ ["--cat" as string]: colorVar(code) }}>
      <h2 id="europa-h" className="display">{t.sec.europa.titulo}</h2>
      <p className="lede">{t.c.intro}</p>
      {!s ? <p className="status">{t.c.cargando}</p> : <>
        <div className="controls sticky-controls">
          <label className="ctl"><span className="ctl-label">{t.c.categoria}</span>
            <select value={code} onChange={(e) => setCode(e.target.value)}>
              <option value="TOTAL">{t.c.total}</option>
              {divisions.map((d) => (
                <optgroup key={d.code} label={label(d.code)}>
                  <option value={d.code}>{label(d.code)}</option>
                  {cats.filter((c) => c.parent === d.code).map((c) => <option key={c.code} value={c.code}>· {c[lang]}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <YearControl years={years} year={year} onChange={setYear} playing={playing} onToggle={togglePlay} />
        </div>
        <p className="note">{t.c.comunes}</p>
        {isGroup && <p className="note">{t.c.gruposFaltan}</p>}
        <p className="insight" aria-live="polite"><RichText text={insightEurope(s, cats, meta.geos, code, year, lang)} /></p>

        <div className="sub-block">
          <h3 className="sub-h">{t.c.c1}: <CatLink code={code}>{label(code)}</CatLink>, {yLabel}</h3>
          <p className="sub-lede">{t.c.c1sub}</p>
          <div className="controls">
            <Seg label={t.a.metrica} value={metric} onChange={setMetric} options={mOpts} />
            <Seg label={t.c.frente} value={diff} onChange={setDiff} options={diffOpts} />
          </div>
          <Ranking s={s} geos={meta.geos} code={code} year={year} metric={metric} diff={diff} selected={countries} onToggle={toggleCountry} />
          <p className="note">{metric === "pps_pc" ? `${t.c.pps} ` : ""}{t.c.euroNoUK} * = {t.provisional}.</p>
        </div>

        <div className="sub-block">
          <h3 className="sub-h">{t.c.c2}: <CatLink code={code}>{label(code)}</CatLink></h3>
          <p className="sub-lede">{t.c.c2sub}</p>
          <div className="controls">
            <Seg label={t.a.metrica} value={lineM} onChange={setLineM}
              options={LINE_METRICS.map((m) => ({ id: m, label: m === "index" ? t.c.crecimiento : m === "diff" ? t.c.difEsUe : t.m[m].short }))} />
            {lineM === "index" && (
              <label className="ctl"><span className="ctl-label">{t.b.base}</span>
                <select value={baseStr} onChange={(e) => setBaseStr(e.target.value)}>{s.years.slice(0, -2).map((y) => <option key={y}>{y}</option>)}</select>
              </label>
            )}
            {lineM !== "diff" && (
              <label className="ctl"><span className="ctl-label">{t.c.anadirPais}</span>
                <select value="" onChange={(e) => e.target.value && toggleCountry(e.target.value)}>
                  <option value="">…</option>
                  {meta.geos.filter((g) => !countries.includes(g.code)).map((g) => <option key={g.code} value={g.code}>{g[lang]}</option>)}
                </select>
              </label>
            )}
          </div>
          <CountryLines s={s} geos={meta.geos} code={code} metric={lineM} base={Number(baseStr)} countries={countries} onRemove={toggleCountry} />
        </div>

        <div className="sub-block">
          <h3 className="sub-h">{t.c.c3}, {yLabel}</h3>
          <p className="sub-lede">{t.c.c3sub}</p>
          <div className="controls">
            <label className="ctl"><span className="ctl-label">{t.c.socio}</span>
              <select value={partner} onChange={(e) => setPartner(e.target.value)}>
                {meta.geos.filter((g) => g.code !== "ES").map((g) => <option key={g.code} value={g.code}>{g[lang]}</option>)}
              </select>
            </label>
            <Seg label={t.a.metrica} value={c3m} onChange={setC3m} options={mOpts} />
          </div>
          <PairBars s={s} geos={meta.geos} cats={cats} partner={partner} year={year} metric={c3m}
            selectedCode={divisionOf(code) ?? ""} onSelect={setCode} />
        </div>

        <div className="sub-block">
          <h3 className="sub-h">{t.c.c4}, {yLabel}</h3>
          <p className="sub-lede">{t.c.c4sub}</p>
          <div className="controls">
            <Seg label={t.a.metrica} value={hm} onChange={setHm} options={mOpts} />
            <Seg label={t.c.frente} value={hdif} onChange={setHdif} options={diffOpts} />
          </div>
          <Heatmap s={s} geos={meta.geos} cats={cats} year={year} metric={hm} diff={hdif}
            selected={countries} selectedCode={divisionOf(code) ?? ""}
            onCell={(g, c) => { setCode(c); if (!countries.includes(g)) toggleCountry(g); }} />
          <p className="note">{hdif === "none" ? t.c.escalaColumna : t.c.escalaDif(geoName(meta.geos, hdif, lang))}</p>
        </div>
        <p className="note">{t.c.eurostat(fmtDate(meta.vintage.eurostat_updated.gov_10a_exp ?? meta.vintage.built, lang))}</p>
      </>}
    </section>
  );
}
