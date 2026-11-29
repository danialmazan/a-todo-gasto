import { useEffect, useState } from "react";
import { useLang, useT } from "../i18n";
import { num } from "../lib/format";
import { chartPng, download, pageUrl, shareOrDownload, standaloneSvg, toCsv, type ShareMeta } from "../lib/share";

type Rows = (string | number | null | undefined)[][];

/** Fila de acciones bajo cada gráfico: compartir imagen, PNG, SVG, CSV y enlace.
 *  Los gráficos HTML (sin SVG) ofrecen solo CSV y enlace. */
export function ChartActions({ csv, meta, file, table = true }: { csv: () => Rows; meta: Omit<ShareMeta, "lang">; file: string; table?: boolean }) {
  const t = useT(), lang = useLang();
  const [msg, setMsg] = useState("");
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };
  // El gráfico se localiza por su atributo data-chart (se monta antes que esta fila).
  const svg = () => document.querySelector<SVGSVGElement>(`[data-chart="${file}"] svg.chart-svg, [data-chart="${file}"] svg.sankey`);
  const [withImage, setWithImage] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { const v = !!svg(); if (v !== withImage) setWithImage(v); });
  const full: ShareMeta = { ...meta, lang };
  const name = `a-todo-gasto-${file}`;
  const run = (f: () => Promise<void>) => () => { f().catch(() => flash(t.share.error)); };

  const share = run(async () => {
    const el = svg(); if (!el) return;
    const blob = await chartPng(el, full); if (!blob) return;
    const r = await shareOrDownload(blob, `${name}.png`, meta.title, pageUrl(meta.section));
    if (r === "downloaded") flash(t.share.descargado);
  });
  const png = run(async () => { const el = svg(); if (!el) return; const b = await chartPng(el, full); if (b) download(b, `${name}.png`); });
  const svgDl = run(async () => { const el = svg(); if (!el) return; const { text } = await standaloneSvg(el); download(new Blob([text], { type: "image/svg+xml" }), `${name}.svg`); });
  const csvDl = () => download(toCsv(csv()), `${name}.csv`);
  const link = run(async () => { await navigator.clipboard.writeText(pageUrl(meta.section)); flash(t.share.copiado); });

  return (
    <div className="chart-actions" role="group" aria-label={t.share.grupo}>
      {withImage && <button type="button" onClick={share} className="primary">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 7l4-4 4 4M4 11v5h12v-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {t.share.compartir}</button>}
      {withImage && <button type="button" onClick={png}>PNG</button>}
      {withImage && <button type="button" onClick={svgDl}>SVG</button>}
      <button type="button" onClick={csvDl}>CSV</button>
      <button type="button" onClick={link}>{t.share.enlace}</button>
      <span className="flash" role="status" aria-live="polite">{msg}</span>
      {table && (
        <details className="table-details" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
          <summary>{t.b.tablaVer}</summary>
          {open && <DataTable rows={csv()} caption={meta.title} />}
        </details>
      )}
    </div>
  );
}

/** Tabla accesible con los mismos datos que el CSV (alternativa textual al gráfico). */
function DataTable({ rows, caption }: { rows: Rows; caption: string }) {
  const lang = useLang();
  const [head, ...body] = rows;
  const fmt = (v: Rows[number][number]) => (v == null ? "–" : typeof v === "number" ? num(v, lang, Math.abs(v) >= 1000 ? 0 : Math.abs(v) < 10 ? 2 : 1) : v);
  return (
    <div className="table-wrap">
      <table>
        <caption className="vh">{caption}</caption>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{fmt(h)}</th>)}</tr></thead>
        <tbody>{body.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{fmt(c)}</th> : <td key={j}>{fmt(c)}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}
