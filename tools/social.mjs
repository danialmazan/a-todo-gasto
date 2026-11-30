// Genera las imágenes para compartir con Chrome headless:
//   public/social.png y public/social-en.png (1200×630, Open Graph y Twitter)
//   .local/catalogue/a-todo-gasto-lead.png (1000×600 a 2×, tarjeta del catálogo de danielalmazan.com)
// Uso: npm run social   (CHROME=/ruta/a/chrome para otro navegador)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const spain = JSON.parse(readFileSync(`${root}public/data/spain.json`, "utf8"));
const i = spain.years.length - 1, y = spain.years[i], prov = spain.provisional[i];
const total = spain.nominal.TOTAL[i];
const gdp = spain.macro.gdp[spain.macro.years.indexOf(y)];
const divs = Array.from({ length: 10 }, (_, k) => `GF${String(k + 1).padStart(2, "0")}`)
  .map((c) => ({ c, share: spain.nominal[c][i] / total })).sort((a, b) => b.share - a.share);
const COL = { GF01: "#66707F", GF02: "#6E7A2A", GF03: "#0E6F7A", GF04: "#CF6410", GF05: "#2B9A5E", GF06: "#A8741C", GF07: "#D9363E", GF08: "#D35AB0", GF09: "#2563D6", GF10: "#5B2D93" };
const group = (n, sep) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
let acc = 0;
const stops = divs.map((d) => { const a = (acc * 100).toFixed(2); acc += d.share; return `${COL[d.c]} ${a}% ${(acc * 100).toFixed(2)}%`; }).join(",");

const T = {
  es: { lema: "Cuánto gastan las Administraciones Públicas en España, en qué y cómo se compara con Europa",
    kicker: `En ${y}${prov ? " (provisional)" : ""}, el gasto público fue de`, fig: group(total, "."), unit: "M€",
    pib: `${(100 * total / gdp).toFixed(1).replace(".", ",")} % del PIB`, src: "Datos: IGAE y Eurostat" },
  en: { lema: "How much Spain's public administrations spend, on what, and how it compares with Europe",
    kicker: `In ${y}${prov ? " (provisional)" : ""}, public spending was`, fig: group(total, ","), unit: "€m",
    pib: `${(100 * total / gdp).toFixed(1)}% of GDP`, src: "Data: IGAE and Eurostat" },
};
const font = (p) => `file://${root}node_modules/@fontsource-variable/${p}`;
const logo = `<svg viewBox="0 0 48 48" width="64" height="64"><path d="M30 10.5a14 14 0 1 0 0 27" fill="none" stroke="#171C3A" stroke-width="5.2" stroke-linecap="round"/><path d="M9 20.5h11c4.5 0 7-3.5 11-3.5h5" fill="none" stroke="#5B2D93" stroke-width="3.6" stroke-linecap="round"/><path d="M9 20.5h11c4.5 0 7 1 11 1h5" fill="none" stroke="#D9363E" stroke-width="3.6" stroke-linecap="round"/><path d="M9 27.5h11c4.5 0 7 1 11 1h5" fill="none" stroke="#66707F" stroke-width="3.6" stroke-linecap="round"/><path d="M9 27.5h11c4.5 0 7 3.5 11 3.5h5" fill="none" stroke="#CF6410" stroke-width="3.6" stroke-linecap="round"/></svg>`;

function page(lang, safe = false) {
  const t = T[lang];
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${font("bricolage-grotesque/files/bricolage-grotesque-latin-wdth-normal.woff2")});font-weight:200 800;font-stretch:75% 100%}
@font-face{font-family:H;src:url(${font("hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2")});font-weight:100 900}
html,body{margin:0;width:100vw;height:100vh;background:#F6F7FB;color:#171C3A;overflow:hidden}
body{display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;padding:5.5vh 5vw 5vh;font-family:H}
.stripe{position:fixed;top:0;left:0;right:0;height:1.4vh;display:flex}.stripe i{flex:1}
.top{display:flex;align-items:center;gap:1.2vw}.title{font-family:B;font-weight:800;font-stretch:75%;font-size:11vh;letter-spacing:-.02em;line-height:1}
.top svg{width:10vh;height:10vh}
.lema{font-size:3.6vh;color:#5B6178;margin:1.6vh 0 0;max-width:70vw;line-height:1.3}
.kicker{font-size:3.6vh;margin:0 0 1vh}
.fig{display:flex;align-items:flex-end;gap:1.5vw}
.num{font-family:B;font-weight:800;font-stretch:75%;font-size:30vh;line-height:.74;letter-spacing:-.02em;background:linear-gradient(180deg,${stops});-webkit-background-clip:text;background-clip:text;color:transparent;padding-top:1vh}
.unit{font-family:B;font-weight:800;font-stretch:75%;font-size:9vh;line-height:.8}
.foot{display:flex;justify-content:space-between;align-items:flex-end;font-size:3vh;color:#5B6178}
.foot b{color:#171C3A}
/* Tarjeta del catálogo: en móvil se recorta a 2:1 desde el centro, así que todo el contenido va en la franja central. */
body.safe{padding:13.9vh 5vw 13.4vh}body.safe .num{font-size:26vh}
</style><body${safe ? ' class="safe"' : ""}>
<div class="stripe">${Object.values(COL).map((c) => `<i style="background:${c}"></i>`).join("")}</div>
<div><div class="top"><span class="title">A todo gasto</span>${logo}</div><p class="lema">${t.lema}</p></div>
<div><p class="kicker">${t.kicker}</p><div class="fig"><span class="num">${t.fig}</span><span class="unit">${t.unit}</span></div></div>
<div class="foot"><span><b>${t.pib}</b> · ${t.src}</span><span><b>danielalmazan.com</b>/a-todo-gasto</span></div>
</body></html>`;
}

mkdirSync(`${root}.local/catalogue`, { recursive: true });
mkdirSync(`${root}.local/social`, { recursive: true });
const shot = (out, lang, w, h, scale, safe = false) => {
  const html = `${root}.local/social/share-${lang}.html`;
  writeFileSync(html, page(lang, safe));
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, "--virtual-time-budget=4000",
    `--screenshot=${root}${out}`, `file://${html}`], { stdio: "ignore" });
  console.log(`ok ${out}`);
};
shot("public/social.png", "es", 1200, 630, 1);
shot("public/social-en.png", "en", 1200, 630, 1);
shot(".local/catalogue/a-todo-gasto-lead.png", "es", 1000, 600, 2, true);
