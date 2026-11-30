import { useCallback, useMemo } from "react";
import type { CoreData } from "../data";
import { useLang, useT } from "../i18n";
import { shortName } from "../lib/cofog";
import { PRESET_STARTS } from "../lib/change";
import { SpainSeries, type MetricId } from "../lib/metrics";
import { useParam } from "../lib/url";
import { RichText } from "./CatModal";
import { insightChange } from "../lib/insights";
import type { ContextShow } from "./charts";
import { ContextToggles } from "./charts";
import { Decomposition, type DecoMetric, type DecoView } from "./Decomposition";
import { StackedArea } from "./StackedArea";
import { Trajectories, type TrajMetric } from "./Trajectories";
import { Seg } from "./ui";

const B1_METRICS: MetricId[] = ["real", "pct_gdp", "real_pc", "nominal", "pct_total"];
const B2_METRICS: TrajMetric[] = ["real", "pct_gdp", "real_pc", "nominal", "index"];
const B4_METRICS: DecoMetric[] = ["real", "nominal", "pct_gdp"];
const B4_VIEWS: DecoView[] = ["contrib", "abs", "rel"];
const DEFAULT_SERIES = "GF10,GF07,GF09,GF04";

/** Unidad de los ejes según la métrica. */
function unitOf(m: string, lang: "es" | "en", base: number): string {
  const es = lang === "es";
  switch (m) {
    case "real": return es ? `miles de millones de euros de ${base}` : `€ billion, ${base} prices`;
    case "nominal": return es ? "miles de millones de euros corrientes" : "€ billion, current prices";
    case "pct_gdp": return es ? "% del PIB" : "% of GDP";
    case "pct_total": return es ? "% del gasto total" : "% of total spending";
    case "real_pc": return es ? `euros de ${base} por habitante` : `${base} euros per person`;
    default: return "";
  }
}

/** Sección B · ¿Cómo hemos cambiado? */
export function ChangeSection({ data }: { data: CoreData }) {
  const t = useT(), lang = useLang();
  const s = useMemo(() => new SpainSeries(data.spain), [data]);
  const cats = data.meta.categories;
  const base = data.meta.base_year;
  const codes = useMemo(() => new Set(cats.map((c) => c.code)), [cats]);
  const divisions = useMemo(() => cats.filter((c) => c.level === 1).map((c) => c.code), [cats]);
  const oneOf = <T extends string>(list: readonly T[]) => (v: string) => (list.includes(v as T) ? (v as T) : null);

  // Contexto compartido por B1 y B2: ?ctx=gov,ev
  const [ctxStr, setCtxStr] = useParam("ctx", "", useCallback((v: string) => v, []));
  const ctx: ContextShow = { gov: ctxStr.includes("gov"), ev: ctxStr.includes("ev") };
  const setCtx = (c: ContextShow) => setCtxStr([c.gov && "gov", c.ev && "ev"].filter(Boolean).join(","));

  // B1
  const [b1m, setB1m] = useParam<MetricId>("b1", "real", useCallback(oneOf(B1_METRICS), []));
  const [exp, setExp] = useParam("exp", "", useCallback((v: string) => (divisions.includes(v) ? v : null), [divisions]));
  const [hidStr, setHidStr] = useParam("ocultas", "", useCallback((v: string) => v, []));
  const hidden = hidStr ? hidStr.split(",").filter((c) => codes.has(c)) : [];
  const toggleHidden = (c: string) => {
    // Primer clic: ver solo esa; siguientes: alternar.
    const pool = exp ? cats.filter((x) => x.parent === exp).map((x) => x.code) : divisions;
    let next: string[];
    if (hidden.length === 0) next = pool.filter((x) => x !== c);
    else next = hidden.includes(c) ? hidden.filter((x) => x !== c) : [...hidden, c];
    if (next.length >= pool.length) next = [];
    setHidStr(next.join(","));
  };

  // B2
  const [serStr, setSerStr] = useParam("series", DEFAULT_SERIES, useCallback((v: string) => (v.split(",").every((c) => codes.has(c)) ? v : null), [codes]));
  const series = serStr.split(",").filter(Boolean);
  const [b2m, setB2m] = useParam<TrajMetric>("b2", "real", useCallback(oneOf(B2_METRICS), []));
  const [baseStr, setBaseStr] = useParam("base", String(s.years[0]), useCallback((v: string) => (s.years.includes(Number(v)) ? v : null), [s]));
  const addSeries = (c: string) => { if (c && !series.includes(c) && series.length < 6) setSerStr([...series, c].join(",")); };
  const removeSeries = (c: string) => setSerStr(series.filter((x) => x !== c).join(",") || "TOTAL");

  // B4
  const yearOk = useCallback((v: string) => (s.years.includes(Number(v)) ? v : null), [s]);
  const [deStr, setDe] = useParam("de", "2018", yearOk);
  const [aStr, setA] = useParam("a", String(s.last), yearOk);
  let from = Number(deStr), to = Number(aStr);
  if (from > to) [from, to] = [to, from];
  const [b4m, setB4m] = useParam<DecoMetric>("b4", "real", useCallback(oneOf(B4_METRICS), []));
  const [b4v, setB4v] = useParam<DecoView>("vista", "contrib", useCallback(oneOf(B4_VIEWS), []));
  const presets = PRESET_STARTS.filter((y) => s.years.includes(y) && y < s.last);

  const metricOpts = <T extends string>(list: T[]) => list.map((m) => ({ id: m, label: m === "index" ? t.b.indice : t.m[m as MetricId].short, title: m === "index" ? t.b.indiceDesc(Number(baseStr)) : t.m[m as MetricId].desc(base) }));
  const label = (c: string) => (c === "TOTAL" ? t.b.total : shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c));

  return (
    <section id="cambio" className="chapter" aria-labelledby="cambio-h">
      <h2 id="cambio-h" className="display">{t.sec.cambio.titulo}</h2>
      <p className="insight"><RichText text={insightChange(s, cats, s.years[0], s.last, "real", lang)} /></p>
      <p className="lede">{t.b.intro}</p>

      <div className="sub-block">
        <h3 className="sub-h">{t.b.b1}</h3>
        <p className="sub-lede">{t.b.b1sub}</p>
        <div className="controls">
          <Seg label={t.a.metrica} value={b1m} onChange={setB1m} options={metricOpts(B1_METRICS)} />
          <ContextToggles show={ctx} onChange={setCtx} />
        </div>
        <StackedArea s={s} cats={cats} metric={b1m} expanded={exp || null} hidden={hidden}
          onToggleHidden={toggleHidden} onExpand={(c) => { setHidStr(""); setExp(c ?? ""); }} onShowAll={() => setHidStr("")}
          ctx={ctx} unit={unitOf(b1m, lang, base)} />
        {(ctx.gov || ctx.ev) && <p className="note">{t.b.notaGobiernos}</p>}
      </div>

      <div className="sub-block">
        <h3 className="sub-h">{t.b.b2}</h3>
        <p className="sub-lede">{t.b.b2sub}</p>
        <div className="controls">
          <Seg label={t.a.metrica} value={b2m} onChange={setB2m} options={metricOpts(B2_METRICS)} />
          {b2m === "index" && (
            <label className="ctl"><span className="ctl-label">{t.b.base}</span>
              <select value={baseStr} onChange={(e) => setBaseStr(e.target.value)}>
                {s.years.filter((y) => y < s.last).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          )}
          <label className="ctl"><span className="ctl-label">{t.b.anadir}</span>
            <select value="" onChange={(e) => addSeries(e.target.value)} disabled={series.length >= 6} title={series.length >= 6 ? t.b.maximo : undefined}>
              <option value="">…</option>
              <option value="TOTAL" disabled={series.includes("TOTAL")}>{t.b.total}</option>
              {divisions.map((d) => (
                <optgroup key={d} label={label(d)}>
                  <option value={d} disabled={series.includes(d)}>{label(d)}</option>
                  {cats.filter((c) => c.parent === d && s.years.some((y) => (s.nominal(c.code, y) ?? 0) > 0)).map((c) => (
                    <option key={c.code} value={c.code} disabled={series.includes(c.code)}>· {c[lang]}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <ContextToggles show={ctx} onChange={setCtx} />
        </div>
        <Trajectories s={s} cats={cats} codes={series} metric={b2m} base={Number(baseStr)} ctx={ctx}
          unit={b2m === "index" ? t.b.indiceDesc(Number(baseStr)) : unitOf(b2m, lang, base)} onRemove={removeSeries} />
      </div>

      <div className="sub-block">
        <h3 className="sub-h">{t.b.b4}</h3>
        <p className="sub-lede">{t.b.b4sub}</p>
        <div className="controls">
          <label className="ctl"><span className="ctl-label">{t.b.desde}</span>
            <select value={from} onChange={(e) => setDe(e.target.value)}>{s.years.filter((y) => y < to).map((y) => <option key={y} value={y}>{y}</option>)}</select>
          </label>
          <label className="ctl"><span className="ctl-label">{t.b.hasta}</span>
            <select value={to} onChange={(e) => setA(e.target.value)}>{s.years.filter((y) => y > from).map((y) => <option key={y} value={y}>{y}{s.isProvisional(y) ? ` (${t.provisional})` : ""}</option>)}</select>
          </label>
          <div className="ctl presets" role="group" aria-label={t.b.atajos}>
            <span className="ctl-label">{t.b.atajos}</span>
            {presets.map((y) => (
              <button key={y} type="button" className="chip" aria-pressed={from === y && to === s.last}
                onClick={() => { setDe(String(y)); setA(String(s.last)); }}>{y}–{String(s.last).slice(2)}</button>
            ))}
          </div>
        </div>
        <div className="controls">
          <Seg label={t.a.metrica} value={b4m} onChange={setB4m} options={metricOpts(B4_METRICS)} />
          <Seg label={t.b.vista} value={b4v} onChange={setB4v}
            options={[{ id: "contrib", label: t.b.vContrib }, { id: "abs", label: t.b.vCambio }, { id: "rel", label: t.b.vRel }]} />
        </div>
        <p className="insight" aria-live="polite"><RichText text={insightChange(s, cats, from, to, b4m, lang)} /></p>
        <Decomposition s={s} cats={cats} from={from} to={to} metric={b4m} view={b4v} />
      </div>
    </section>
  );
}
