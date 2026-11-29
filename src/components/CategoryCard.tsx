import type { Europe, Meta } from "../data";
import { useLazy } from "../data";
import { useLang, useT } from "../i18n";
import { INFO, colorVar, divisionOf, shortName, type DivisionCode } from "../lib/cofog";
import { num, pp, signed } from "../lib/format";
import { fmtMetric } from "../lib/fmtMetric";
import { europeValue, METRICS, type SpainSeries } from "../lib/metrics";
import { CatIcon, ProvisionalTag } from "./ui";

function Sparkline({ points, year, provisional }: { points: { year: number; value: number }[]; year: number; provisional: (y: number) => boolean }) {
  if (points.length < 2) return null;
  const W = 300, H = 72, P = 4;
  const xs = (y: number) => P + ((y - points[0].year) / (points[points.length - 1].year - points[0].year)) * (W - 2 * P);
  const max = Math.max(...points.map((p) => p.value)), min = 0;
  const ys = (v: number) => H - P - ((v - min) / (max - min || 1)) * (H - 2 * P);
  const firm = points.filter((p) => !provisional(p.year));
  const lastFirm = firm[firm.length - 1];
  const prov = points.filter((p) => provisional(p.year));
  const line = (pts: typeof points) => pts.map((p, i) => `${i ? "L" : "M"}${xs(p.year).toFixed(1)} ${ys(p.value).toFixed(1)}`).join("");
  const cur = points.find((p) => p.year === year);
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={`${line(points)}L${xs(points[points.length - 1].year)} ${H - P}L${xs(points[0].year)} ${H - P}Z`} className="spark-area" />
      <path d={line(firm)} className="spark-line" />
      {prov.length > 0 && lastFirm && <path d={line([lastFirm, ...prov])} className="spark-line prov" />}
      {cur && <circle cx={xs(cur.year)} cy={ys(cur.value)} r={3.5} className="spark-dot" />}
      <text x={P} y={H - 6} className="spark-yr">{points[0].year}</text>
      <text x={W - P} y={H - 6} className="spark-yr" textAnchor="end">{points[points.length - 1].year}</text>
    </svg>
  );
}

export function CategoryCard({ code, year, s, meta, onClose }: {
  code: string; year: number; s: SpainSeries; meta: Meta; onClose?: () => void;
}) {
  const t = useT(), lang = useLang();
  const base = meta.base_year;
  const cat = meta.categories.find((c) => c.code === code);
  const official = cat ? cat[lang] : code;
  const div = divisionOf(code) as DivisionCode | null;
  const isGroup = code.length === 6; // GFxxyy (TOTAL también tiene 5 letras)
  const name = code === "TOTAL" ? t.a.fichaTotal : shortName(code, lang, official);
  const info = div ? INFO[div] : null;
  const parentName = isGroup && div ? shortName(div, lang, meta.categories.find((c) => c.code === div)?.[lang] ?? div) : null;
  const yLabel = `${year}${s.isProvisional(year) ? ` (${t.provisional})` : ""}`;

  const eu = useLazy<Europe>(isGroup ? "europe_groups.json" : "europe.json", true);
  const ref = meta.europe.reference_year;
  const esEu = eu ? europeValue(eu, "ES", code, ref, "pct_gdp") : null;
  const ue = eu ? europeValue(eu, "EU27_2020", code, ref, "pct_gdp") : null;

  const changes = [year - 1, 2019, 2007, s.years[0]].filter((y, i, a) => y < year && s.years.includes(y) && a.indexOf(y) === i);
  const shareNow = s.value(code, year, "pct_total");

  return (
    <aside className="card" aria-labelledby="card-h" style={{ ["--cat" as string]: colorVar(code) }}>
      <header className="card-h">
        <span className="ic" style={{ color: colorVar(code) }}><CatIcon code={code} /></span>
        <div>
          <h3 id="card-h">{name}</h3>
          {parentName && <p className="soft small">{t.ficha.parteDe(parentName)}</p>}
          {code !== "TOTAL" && official !== name && <p className="soft small">{t.ficha.oficial}: {official}</p>}
        </div>
        {onClose && <button type="button" className="x" onClick={onClose} aria-label={t.ficha.cerrar}>×</button>}
      </header>
      {info && !isGroup && <p className="def">{info.def[lang]}</p>}
      {info?.note && !isGroup && <p className="note">{info.note[lang]}</p>}
      {code === "TOTAL" && <p className="def">{t.apertura.explica}</p>}

      <h4>{t.ficha.cifras(String(year))} {s.isProvisional(year) && <ProvisionalTag />}</h4>
      <dl className="metrics">
        {METRICS.filter((m) => !(code === "TOTAL" && m === "pct_total")).map((m) => (
          <div key={m}><dt>{t.m[m].label}</dt><dd>{fmtMetric(s.value(code, year, m), m, lang)}</dd></div>
        ))}
      </dl>

      <h4>{t.ficha.evolucion(base)}</h4>
      <Sparkline points={s.series(code, "real")} year={year} provisional={(y) => s.isProvisional(y)} />

      {changes.length > 0 && <>
        <h4>{t.ficha.cambios}</h4>
        <dl className="changes">
          {changes.map((y0) => {
            const c = s.change(code, y0, year, "real");
            const sh0 = s.value(code, y0, "pct_total");
            return (
              <div key={y0}>
                <dt>{t.ficha.frente(y0)}</dt>
                <dd>{c == null ? "–" : `${signed(c, lang)}${lang === "es" ? " %" : "%"}`}
                  {code !== "TOTAL" && shareNow != null && sh0 != null && <span className="soft sub-dd">{t.ficha.peso}: {pp(shareNow - sh0, lang)}</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </>}

      <h4>{t.ficha.ue(ref)}</h4>
      {esEu != null && ue != null ? (
        <div className="vs">
          {[{ k: t.ficha.espana, v: esEu, c: "es" }, { k: t.ficha.ue27, v: ue, c: "eu" }].map((r) => (
            <div key={r.c} className={`vs-row ${r.c}`}>
              <span>{r.k}</span>
              <span className="bar"><i style={{ width: `${(100 * r.v) / Math.max(esEu, ue)}%` }} /></span>
              <span className="v">{num(r.v, lang, r.v < 1 ? 2 : 1)}{lang === "es" ? " %" : "%"}</span>
            </div>
          ))}
        </div>
      ) : <p className="soft small">{eu ? t.ficha.ueSin : "…"}</p>}

      <p className="src">{t.ficha.fuente(yLabel)}</p>
    </aside>
  );
}
