import { useMemo } from "react";
import type { Category } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, ICON_PATHS, colorVar, shortName, type DivisionCode } from "../lib/cofog";
import { decompose } from "../lib/change";
import { eurM, num, pct, pp, signed } from "../lib/format";
import { useWidth } from "../lib/hooks";
import type { MetricId, SpainSeries } from "../lib/metrics";
import { linear } from "./charts";
import { ChartActions } from "./ChartActions";
import { useCatOpen } from "./CatModal";


export type DecoMetric = Extract<MetricId, "real" | "nominal" | "pct_gdp">;
export type DecoView = "contrib" | "abs" | "rel";

export function Decomposition({ s, cats, from, to, metric, view }: {
  s: SpainSeries; cats: Category[]; from: number; to: number; metric: DecoMetric; view: DecoView;
}) {
  const t = useT(), lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const openCat = useCatOpen();
  const narrow = width < 600;
  const label = (c: string) => shortName(c, lang, cats.find((x) => x.code === c)?.[lang] ?? c);
  const r = useMemo(() => {
    const a: Record<string, number> = {}, b: Record<string, number> = {};
    for (const c of DIVISIONS) {
      const va = s.value(c, from, metric), vb = s.value(c, to, metric);
      if (va != null && vb != null) { a[c] = va; b[c] = vb; }
    }
    return decompose(a, b);
  }, [s, from, to, metric]);

  const isPp = metric === "pct_gdp";
  // Con un cambio total casi nulo no se reparte en porcentajes del cambio: se muestra el cambio absoluto.
  const effView: DecoView = view === "contrib" && r.nearZero ? "abs" : view;
  const barVal = (row: (typeof r.rows)[number]) =>
    effView === "rel" ? row.rel ?? 0 : effView === "contrib" ? (isPp ? row.delta : row.pp ?? 0) : row.delta;
  const totalVal = effView === "rel" ? r.rel ?? 0 : effView === "contrib" ? (isPp ? r.delta : r.rel ?? 0) : r.delta;
  const fmtAbs = (v: number) => (isPp ? pp(v, lang, 2) : `${v > 0 ? "+" : ""}${eurM(v, lang, Math.abs(v) >= 1000 ? "short" : "full")}`);
  const fmtBar = (row: (typeof r.rows)[number] | null) => {
    const v = row ? barVal(row) : totalVal;
    if (effView === "rel") return `${signed(v, lang)}${lang === "es" ? " %" : "%"}`;
    if (effView === "abs") return fmtAbs(v);
    const share = row ? row.shareOfChange : 100;
    const main = isPp ? pp(v, lang, 2) : pp(v, lang, 1);
    return share == null ? main : `${main} (${num(share, lang, 0)}${lang === "es" ? " %" : "%"})`;
  };

  const rows = [...r.rows].sort((a, b) => barVal(b) - barVal(a));
  const vals = [...rows.map(barVal), totalVal];
  const ext = Math.max(...vals.map(Math.abs), 1e-9);
  const W = Math.max(width, 300);
  const nameW = narrow ? 130 : 210, valW = narrow ? 104 : 150;
  const rowH = narrow ? 30 : 32;
  const H = (rows.length + 1) * rowH + 16;
  const hasNeg = vals.some((v) => v < 0), hasPos = vals.some((v) => v > 0);
  const x0 = nameW, x1 = W - valW;
  const x = linear(hasNeg && hasPos ? [-ext, ext] : hasNeg ? [-ext, 0] : [0, ext], [x0, x1]);
  const zero = x(0);

  const summary = isPp
    ? t.b.resumenPp(from, to, pp(r.delta, lang, 2))
    : t.b.resumen(from, to, `${signed(r.rel ?? 0, lang)}${lang === "es" ? " %" : "%"}`, fmtAbs(r.delta));
  const expl = r.nearZero && view === "contrib" ? t.b.casiCero
    : effView === "contrib" ? (isPp ? t.b.explContribPp : t.b.explContrib) : effView === "rel" ? t.b.explRel : t.b.explAbs;

  const bar = (v: number, yy: number, fill: string, key: string) => {
    const xa = Math.min(zero, x(v)), w = Math.abs(x(v) - zero);
    return <rect key={key} x={xa} y={yy + 6} width={Math.max(w, 1)} height={rowH - 12} rx={3} fill={fill} />;
  };

  return (
    <div className="deco" ref={ref} data-chart="cambio">
      <p className="deco-sum">{summary}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg deco-svg" role="group" aria-label={summary}>
        <line x1={zero} x2={zero} y1={0} y2={H - 8} className="zero-line" />
        {rows.map((row, i) => {
          const yy = i * rowH, v = barVal(row);
          return (
            <g key={row.code}>
              {/* Texto SVG (no foreignObject) para que la imagen exportada no quede «contaminada». */}
              <g transform={`translate(0 ${yy + rowH / 2 - 8})`} style={{ color: colorVar(row.code) }}>
                <path d={ICON_PATHS[row.code as DivisionCode]} transform="scale(0.8)" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {(() => {
                const lines = wrapName(label(row.code), Math.floor((nameW - 30) / 7));
                return (
                  <text className="deco-name cat-link-svg" x={22} y={yy + rowH / 2 + 4.5 - (lines.length - 1) * 7}
                    role="button" tabIndex={0} aria-label={label(row.code)} onClick={() => openCat?.(row.code)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCat?.(row.code); } }}>
                    {lines.map((ln, k) => <tspan key={k} x={22} dy={k ? 14 : 0}>{ln}</tspan>)}
                  </text>
                );
              })()}
              {bar(v, yy, colorVar(row.code), row.code)}
              <text x={x1 + 8} y={yy + rowH / 2 + 4.5}
                className={`deco-v${v < 0 ? " neg" : ""}`}>{fmtBar(row)}</text>
            </g>
          );
        })}
        <line x1={0} x2={W} y1={rows.length * rowH + 4} y2={rows.length * rowH + 4} className="sep" />
        <g transform={`translate(0 ${rows.length * rowH + 8})`}>
          <text x={0} y={rowH / 2 + 4.5} className="deco-total">{t.b.total}</text>
          {bar(totalVal, 0, "var(--ink)", "total")}
          <text x={x1 + 8} y={rowH / 2 + 4.5} className="deco-v strong">{fmtBar(null)}</text>
        </g>
      </svg>
      <p className="note">{expl}</p>
      <details className="table-details">
        <summary>{t.b.tablaVer}</summary>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col"><span className="vh">COFOG</span></th><th scope="col">{from}</th><th scope="col">{to}</th><th scope="col">{t.b.vCambio}</th><th scope="col">{t.b.vRel}</th>{!isPp && <th scope="col">{t.b.vContrib}</th>}</tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code}>
                  <th scope="row">{label(row.code)}</th>
                  <td>{isPp ? pct(row.start, lang, 2) : eurM(row.start, lang)}</td>
                  <td>{isPp ? pct(row.end, lang, 2) : eurM(row.end, lang)}</td>
                  <td>{fmtAbs(row.delta)}</td>
                  <td>{row.rel == null ? "–" : `${signed(row.rel, lang)}${lang === "es" ? " %" : "%"}`}</td>
                  {!isPp && <td>{row.pp == null ? "–" : pp(row.pp, lang)}</td>}
                </tr>
              ))}
              <tr className="tot">
                <th scope="row">{t.b.total}</th>
                <td>{isPp ? pct(r.totalStart, lang, 2) : eurM(r.totalStart, lang)}</td>
                <td>{isPp ? pct(r.totalEnd, lang, 2) : eurM(r.totalEnd, lang)}</td>
                <td>{fmtAbs(r.delta)}</td>
                <td>{r.rel == null ? "–" : `${signed(r.rel, lang)}${lang === "es" ? " %" : "%"}`}</td>
                {!isPp && <td>{r.rel == null ? "–" : pp(r.rel, lang)}</td>}
              </tr>
            </tbody>
          </table>
        </div>
      </details>
      <ChartActions file="cambio" table={false} meta={{ title: summary, subtitle: `${t.b.desde} ${from} · ${t.b.hasta} ${to}`, source: t.share.srcEs, section: "cambio" }}
        csv={() => [["cofog", t.b.anio + " " + from, t.b.anio + " " + to, t.b.vCambio, t.b.vRel, t.b.vContrib + " (p.p.)", "% " + t.b.vCambio.toLowerCase()],
          ...rows.map((row) => [label(row.code), row.start, row.end, row.delta, row.rel, row.pp, row.shareOfChange]),
          [t.b.total, r.totalStart, r.totalEnd, r.delta, r.rel, r.rel, r.nearZero ? null : 100]]} />
    </div>
  );
}

/** Parte un nombre en, como mucho, dos líneas de `max` caracteres. */
function wrapName(name: string, max: number): string[] {
  if (name.length <= max) return [name];
  const words = name.split(" ");
  let a = "";
  while (words.length && (a + " " + words[0]).trim().length <= max) a = (a + " " + words.shift()).trim();
  const b = words.join(" ");
  return [a || name.slice(0, max), b.length > max ? b.slice(0, max - 1) + "…" : b].filter(Boolean);
}
