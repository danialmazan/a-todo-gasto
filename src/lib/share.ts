/**
 * Exportación de gráficos (Q15): imagen PNG con marca para compartir, SVG, CSV de los datos visibles
 * y enlace con el estado del gráfico. Basado en la implementación de «Por decreto».
 */
import bodyFontUrl from "@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2?url";
import displayFontUrl from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wdth-normal.woff2?url";
import { DIVISIONS } from "./cofog";

const BODY = '"Hanken Grotesk Variable", system-ui, sans-serif';
const DISPLAY = '"Bricolage Grotesque Variable", "Arial Narrow", sans-serif';
const ORIGIN = "https://danielalmazan.com";
const PROPS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linejoin", "stroke-linecap",
  "opacity", "font-size", "font-weight", "font-family", "font-stretch", "font-variation-settings", "font-variant-numeric", "visibility", "display"];

export interface ShareMeta { title: string; subtitle?: string; source: string; section: string; lang: "es" | "en"; legend?: { label: string; color: string }[] }

const b64cache = new Map<string, Promise<string>>();
function asDataUrl(url: string) {
  if (!b64cache.has(url)) b64cache.set(url, fetch(url).then((r) => r.blob()).then((b) => new Promise<string>((ok) => {
    const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.readAsDataURL(b);
  })).catch(() => ""));
  return b64cache.get(url)!;
}

function copyStyles(orig: Element, copy: Element) {
  const cs = getComputedStyle(orig);
  copy.setAttribute("style", PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(";"));
  for (let i = 0; i < orig.children.length; i++) copyStyles(orig.children[i], copy.children[i]);
}

/** Resuelve un color CSS (p. ej. «var(--c07)» o «color-mix(…)») a rgb() con el tema actual. */
export function resolveColor(css: string): string {
  const el = document.createElement("span");
  el.style.color = css; el.style.display = "none";
  document.body.append(el);
  const c = getComputedStyle(el).color;
  el.remove();
  return c;
}

/** Copia autónoma del SVG: estilos calculados en línea y fuentes incrustadas. Sin elementos interactivos efímeros. */
export async function standaloneSvg(svg: SVGSVGElement): Promise<{ text: string; w: number; h: number }> {
  const r = svg.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copyStyles(svg, copy);
  copy.querySelectorAll(".cross, .tip, .particle, .hover-dot, rect[fill='transparent']").forEach((n) => n.remove());
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  const [fb, fd] = await Promise.all([asDataUrl(bodyFontUrl), asDataUrl(displayFontUrl)]);
  const st = document.createElementNS("http://www.w3.org/2000/svg", "style");
  st.textContent = `${fb ? `@font-face{font-family:"Hanken Grotesk Variable";font-weight:100 900;src:url(${fb}) format("woff2")}` : ""}${fd ? `@font-face{font-family:"Bricolage Grotesque Variable";font-weight:200 800;font-stretch:75% 100%;src:url(${fd}) format("woff2")}` : ""}`;
  copy.prepend(st);
  const back = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  const vb = copy.viewBox.baseVal;
  back.setAttribute("x", String(vb.x)); back.setAttribute("y", String(vb.y));
  back.setAttribute("width", String(vb.width)); back.setAttribute("height", String(vb.height)); back.setAttribute("fill", bg);
  st.after(back);
  return { text: new XMLSerializer().serializeToString(copy), w, h };
}

async function svgImage(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = []; let cur = "";
  for (const w of text.split(" ")) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

export const pageUrl = (section: string) => `${ORIGIN}${location.pathname}${location.search}#${section}`;

/** PNG con marca: franja de las diez funciones, título, opciones activas, gráfico, leyenda y pie con fuente y enlace. */
export async function chartPng(svg: SVGSVGElement, m: ShareMeta): Promise<Blob | null> {
  await document.fonts?.ready;
  const { text, w, h } = await standaloneSvg(svg);
  const img = await svgImage(text);
  const s = 2, pad = w < 600 ? 20 : 32, W = w + pad * 2, max = w;
  const css = getComputedStyle(document.documentElement);
  const bg = css.getPropertyValue("--bg").trim(), ink = css.getPropertyValue("--ink").trim(), muted = css.getPropertyValue("--muted").trim(), hair = css.getPropertyValue("--hair").trim();
  const meas = document.createElement("canvas").getContext("2d")!;
  const fT = `800 ${w < 600 ? 24 : 30}px ${DISPLAY}`, fS = `400 14px ${BODY}`, fL = `400 13px ${BODY}`;
  meas.font = fT; const lt = wrap(meas, m.title, max);
  meas.font = fS; const ls = m.subtitle ? wrap(meas, m.subtitle, max) : [];
  meas.font = fL;
  const legend = (m.legend ?? []).map((it) => ({ ...it, color: resolveColor(it.color), w: meas.measureText(it.label).width + 26 }));
  const rows: (typeof legend)[] = [[]]; let x = 0;
  for (const it of legend) { if (x + it.w > max && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(it); x += it.w; }
  const lh = w < 600 ? 28 : 34;
  const hL = legend.length ? rows.length * 20 + 10 : 0;
  const url = pageUrl(m.section).replace(/^https:\/\//, "");
  meas.font = `400 12px ${BODY}`; const lsrc = wrap(meas, m.source, max);
  const H = pad + 8 + lt.length * lh + (ls.length ? 6 + ls.length * 20 : 0) + 16 + h + hL + 20 + 1 + 14 + 20 + lsrc.length * 17 + pad / 2;

  const cv = document.createElement("canvas");
  cv.width = W * s; cv.height = H * s;
  const ctx = cv.getContext("2d")!;
  ctx.scale(s, s);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Franja de marca: las diez funciones en su color.
  const band = W / DIVISIONS.length;
  DIVISIONS.forEach((d, i) => { ctx.fillStyle = resolveColor(`var(--c${d.slice(2)})`); ctx.fillRect(i * band, 0, band + 1, 6); });
  let y = pad + 8;
  ctx.textBaseline = "top";
  ctx.font = fT; ctx.fillStyle = ink;
  for (const t of lt) { ctx.fillText(t, pad, y); y += lh; }
  if (ls.length) { y += 6; ctx.font = fS; ctx.fillStyle = muted; for (const t of ls) { ctx.fillText(t, pad, y); y += 20; } }
  y += 16;
  ctx.drawImage(img, pad, y, w, h);
  y += h;
  if (legend.length) {
    y += 10; ctx.font = fL;
    for (const row of rows) {
      let lx = pad;
      for (const it of row) {
        ctx.fillStyle = it.color; ctx.beginPath(); ctx.roundRect(lx, y + 3, 12, 12, 3); ctx.fill();
        ctx.fillStyle = ink; ctx.fillText(it.label, lx + 17, y + 2); lx += it.w;
      }
      y += 20;
    }
  }
  y += 20;
  ctx.fillStyle = hair; ctx.fillRect(pad, y, w, 1);
  y += 14;
  ctx.font = `800 18px ${DISPLAY}`; ctx.fillStyle = ink; ctx.fillText("A todo gasto", pad, y - 2);
  ctx.font = `600 13px ${BODY}`; ctx.textAlign = "right"; ctx.fillText(url.length > 70 ? url.split("?")[0] : url, pad + w, y); ctx.textAlign = "left";
  y += 24;
  ctx.font = `400 12px ${BODY}`; ctx.fillStyle = muted;
  for (const t of lsrc) { ctx.fillText(t, pad, y); y += 17; }
  return new Promise((ok) => cv.toBlob(ok, "image/png"));
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Comparte la imagen con el menú del sistema si puede; si no, la descarga. */
export async function shareOrDownload(blob: Blob, filename: string, title: string, link: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title, text: `${title} · ${link}` }); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; }
  }
  download(blob, filename);
  return "downloaded";
}

/** CSV con separador «,», BOM para Excel y escape de celdas que parecen fórmulas. */
export function toCsv(rows: (string | number | null | undefined)[][]): Blob {
  const cell = (v: string | number | null | undefined) => {
    if (v == null) return "";
    let s = typeof v === "number" ? String(Math.round(v * 1e6) / 1e6) : v;
    if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
}
