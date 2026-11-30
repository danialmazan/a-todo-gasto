// Copia a public/flags solo las banderas que usa el sitio (circle-flags, licencia MIT).
import { copyFileSync, readFileSync, mkdirSync } from "node:fs";
const meta = JSON.parse(readFileSync(new URL("../public/data/meta.json", import.meta.url), "utf8"));
const out = new URL("../public/flags/", import.meta.url);
mkdirSync(out, { recursive: true });
let n = 0;
for (const g of meta.geos) {
  if (!g.iso2) continue;
  const code = g.iso2.toLowerCase();
  copyFileSync(new URL(`../node_modules/circle-flags/flags/${code}.svg`, import.meta.url), new URL(`${code}.svg`, out));
  n++;
}
copyFileSync(new URL("../node_modules/circle-flags/flags/european_union.svg", import.meta.url), new URL("eu.svg", out));
n++;
console.log(`${n} banderas copiadas a public/flags`);
