/** Frases-hallazgo generadas a partir de los datos (Q30).
 *  Catálogo cerrado de plantillas ES/EN; distinguen % de p.p.; sin verbos causales ni valorativos;
 *  umbrales mínimos para no destacar cambios irrelevantes. */
import type { Category, Context, GeoInfo } from "../data";
import type { Lang } from "../i18n";
import { decompose } from "./change";
import { DIVISIONS, shortName } from "./cofog";
import { AGG, profileDistance, type EuropeSeries } from "./europe";
import { num, pp, signed } from "./format";
import type { MetricId, SpainSeries } from "./metrics";

const pctS = (v: number, l: Lang, d = 1) => `${num(v, l, d)}${l === "es" ? " %" : "%"}`;
const sgn = (v: number, l: Lang, d = 1) => `${signed(v, l, d)}${l === "es" ? " %" : "%"}`;
/** Cierra una frase sin duplicar el punto de «p.p.». */
const end = (t: string) => (t.endsWith(".") ? t : `${t}.`);
const list = (xs: string[], l: Lang) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${l === "es" ? "y" : "and"} ${xs[xs.length - 1]}`);
/** Nombre con marca [[código|nombre]]: la interfaz lo convierte en enlace a la ficha (RichText). */
const name = (cats: Category[], c: string, l: Lang) => `[[${c}|${shortName(c, l, cats.find((x) => x.code === c)?.[l] ?? c)}]]`;
const gname = (geos: GeoInfo[], g: string, l: Lang) => geos.find((x) => x.code === g)?.[l] ?? g;

/** A · Reparto de cada 100 € y cambio real desde 2019. */
export function insightWhat(s: SpainSeries, cats: Category[], y: number, l: Lang): string {
  const top = [...DIVISIONS].map((c) => ({ c, v: s.value(c, y, "pct_total") ?? 0 })).sort((a, b) => b.v - a.v).slice(0, 3);
  const parts = top.map((t, i) => (i === 0 ? `${name(cats, t.c, l)} ${l === "es" ? "recibió" : "received"} ${l === "es" ? `${num(t.v, l, 0)} €` : `€${num(t.v, l, 0)}`}` : `${name(cats, t.c, l)}, ${num(t.v, l, 0)}`));
  const head = l === "es"
    ? `En ${y}, de cada 100 € de gasto público, ${list(parts, l)}.`
    : `In ${y}, out of every €100 of public spending, ${list(parts, l)}.`;
  const base = 2018;
  if (y <= base || !s.years.includes(base)) return head;
  const ch = [...DIVISIONS].map((c) => ({ c, v: s.change(c, base, y, "real") })).filter((d) => d.v != null) as { c: string; v: number }[];
  ch.sort((a, b) => b.v - a.v);
  const up = ch[0];
  if (!up || up.v < 1) return head;
  return head + (l === "es"
    ? ` Desde ${base}, la función que más ha crecido en términos reales es ${name(cats, up.c, l)} (${sgn(up.v, l)}).`
    : ` Since ${base}, the function that has grown most in real terms is ${name(cats, up.c, l)} (${sgn(up.v, l)}).`);
}

/** B · Qué funciones explican el cambio entre dos años. */
export function insightChange(s: SpainSeries, cats: Category[], a: number, b: number, m: Extract<MetricId, "real" | "nominal" | "pct_gdp">, l: Lang): string {
  const va: Record<string, number> = {}, vb: Record<string, number> = {};
  for (const c of DIVISIONS) { const x = s.value(c, a, m), z = s.value(c, b, m); if (x != null && z != null) { va[c] = x; vb[c] = z; } }
  const r = decompose(va, vb);
  const out: string[] = [];
  if (m === "pct_gdp") {
    out.push(l === "es"
      ? `Entre ${a} y ${b}, el gasto público pasó del ${pctS(r.totalStart, l)} al ${pctS(r.totalEnd, l)} del PIB (${pp(r.delta, l)})`
      : `Between ${a} and ${b}, public spending went from ${pctS(r.totalStart, l)} to ${pctS(r.totalEnd, l)} of GDP (${pp(r.delta, l)})`);
  } else {
    const byRel = r.rows.filter((x) => x.rel != null && x.start > 0).sort((p, q) => q.rel! - p.rel!);
    const hi = byRel[0], lo = byRel[byRel.length - 1];
    if (hi) out.push(l === "es"
      ? `Entre ${a} y ${b}, la función que más creció fue ${name(cats, hi.code, l)} (${sgn(hi.rel!, l)})${lo && lo.rel! < -1 ? ` y la que más bajó, ${name(cats, lo.code, l)} (${sgn(lo.rel!, l)})` : ""}.`
      : `Between ${a} and ${b}, the function that grew most was ${name(cats, hi.code, l)} (${sgn(hi.rel!, l)})${lo && lo.rel! < -1 ? ` and the one that fell most was ${name(cats, lo.code, l)} (${sgn(lo.rel!, l)})` : ""}.`);
    if (!r.nearZero) {
      const lead = [...r.rows].sort((p, q) => (r.delta >= 0 ? q.delta - p.delta : p.delta - q.delta))[0];
      out.push(l === "es"
        ? `${name(cats, lead.code, l)} explica el ${num(lead.shareOfChange!, l, 0)} % ${r.delta >= 0 ? "del aumento" : "de la caída"} del gasto total.`
        : `${name(cats, lead.code, l)} accounts for ${num(lead.shareOfChange!, l, 0)}% of the ${r.delta >= 0 ? "increase" : "fall"} in total spending.`);
    }
  }
  // Cambio de peso en el total (p.p.): siempre que supere 0,5 p.p.
  const sh = DIVISIONS.map((c) => ({ c, d: (s.value(c, b, "pct_total") ?? 0) - (s.value(c, a, "pct_total") ?? 0) })).sort((p, q) => q.d - p.d);
  const gain = sh[0], loss = sh[sh.length - 1];
  if (gain.d >= 0.5 || loss.d <= -0.5) out.push(l === "es"
    ? `En el reparto del gasto, ${gain.d >= 0.5 ? `${name(cats, gain.c, l)} ganó ${pp(gain.d, l).replace("+", "")}` : ""}${gain.d >= 0.5 && loss.d <= -0.5 ? " y " : ""}${loss.d <= -0.5 ? `${name(cats, loss.c, l)} perdió ${pp(-loss.d, l).replace("+", "")}` : ""}`
    : `In the spending mix, ${gain.d >= 0.5 ? `${name(cats, gain.c, l)} gained ${pp(gain.d, l).replace("+", "")}` : ""}${gain.d >= 0.5 && loss.d <= -0.5 ? " and " : ""}${loss.d <= -0.5 ? `${name(cats, loss.c, l)} lost ${pp(-loss.d, l).replace("+", "")}` : ""}`);
  return out.map(end).join(" ");
}

/** C · Posición de España frente a la UE27 y países con perfil parecido. */
export function insightEurope(s: EuropeSeries, cats: Category[], geos: GeoInfo[], code: string, y: number, l: Lang): string {
  const es = s.value("ES", code, y, "pct_gdp"), eu = s.value(AGG, code, y, "pct_gdp");
  const r = s.ranking(code, y, "pct_gdp");
  const rank = r.ok.findIndex((d) => d.geo === "ES") + 1;
  const what = code === "TOTAL" ? (l === "es" ? "al gasto público total" : "total public spending") : `${l === "es" ? "a " : "on "}${name(cats, code, l)}`;
  const out: string[] = [];
  if (es != null) {
    const d = eu != null ? es - eu : null;
    const comp = d == null || Math.abs(d) < 0.05 ? (eu != null ? (l === "es" ? ", prácticamente igual que la UE27" : ", virtually the same as the EU27") : "")
      : l === "es" ? `, ${pp(Math.abs(d), l).replace("+", "")} ${d > 0 ? "más" : "menos"} que la UE27 (${pctS(eu!, l)})`
        : `, ${pp(Math.abs(d), l).replace("+", "")} ${d > 0 ? "more" : "less"} than the EU27 (${pctS(eu!, l)})`;
    out.push(l === "es"
      ? `En ${y}, España dedicó ${what} el ${pctS(es, l, es < 1 ? 2 : 1)} del PIB${comp}. Es el puesto ${rank} de ${r.ok.length}.`
      : `In ${y}, Spain spent ${pctS(es, l, es < 1 ? 2 : 1)} of GDP ${what}${comp}. It ranks ${rank} of ${r.ok.length}.`);
  }
  if (code === "TOTAL" && eu != null) {
    const diffs = DIVISIONS.map((c) => ({ c, d: (s.value("ES", c, y, "pct_gdp") ?? 0) - (s.value(AGG, c, y, "pct_gdp") ?? 0) })).sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, 2);
    out.push(l === "es"
      ? `Las mayores diferencias con la UE27 están en ${list(diffs.map((x) => `${name(cats, x.c, l)} (${pp(x.d, l)})`), l)}.`
      : `The largest differences from the EU27 are in ${list(diffs.map((x) => `${name(cats, x.c, l)} (${pp(x.d, l)})`), l)}.`);
    const sim = geos.filter((g) => !g.aggregate && g.code !== "ES" && s.has(g.code))
      .map((g) => ({ g: g.code, d: profileDistance(s, "ES", g.code, y, DIVISIONS) })).filter((x) => x.d != null) as { g: string; d: number }[];
    sim.sort((p, q) => p.d - q.d);
    if (sim.length >= 3) out.push(l === "es"
      ? `Por cómo reparten su gasto entre las diez funciones, los países más parecidos a España son ${list(sim.slice(0, 3).map((x) => gname(geos, x.g, l)), l)}.`
      : `By how they split spending across the ten functions, the countries most similar to Spain are ${list(sim.slice(0, 3).map((x) => gname(geos, x.g, l)), l)}.`);
  }
  return out.join(" ");
}

/** D · España frente a la UE27 en el indicador y en el gasto (descriptivo). */
export function insightContext(s: EuropeSeries, ctx: Context, cats: Category[], code: string, ind: string, y: number, l: Lang): string {
  const info = ctx.indicators[ind];
  if (!info) return "";
  const i = ctx.years.indexOf(y);
  const xe = info.values.ES?.[i], xu = info.values[AGG]?.[i];
  const ye = s.value("ES", code, y, "pct_gdp"), yu = s.value(AGG, code, y, "pct_gdp");
  if (xe == null || xu == null || ye == null || yu == null) return "";
  const indName = info[l].toLowerCase();
  const cmpX = Math.abs(xe - xu) < 0.05 * Math.abs(xu) ? (l === "es" ? "similar" : "similar") : xe > xu ? (l === "es" ? "mayor" : "higher") : (l === "es" ? "menor" : "lower");
  const cmpY = Math.abs(ye - yu) < 0.05 ? (l === "es" ? "lo mismo" : "the same") : ye > yu ? (l === "es" ? "más" : "more") : (l === "es" ? "menos" : "less");
  const d = (v: number) => num(v, l, Math.abs(v) < 10 ? 1 : 0);
  return l === "es"
    ? `En ${y}, frente a la UE27, España tiene un valor ${cmpX} en ${indName} (${d(xe)} frente a ${d(xu)}) y dedica ${cmpY} a ${name(cats, code, l)} (${pctS(ye, l, ye < 1 ? 2 : 1)} del PIB frente a ${pctS(yu, l, yu < 1 ? 2 : 1)}).`
    : `In ${y}, compared with the EU27, Spain has a ${cmpX} value for ${indName} (${d(xe)} vs ${d(xu)}) and spends ${cmpY} on ${name(cats, code, l)} (${pctS(ye, l, ye < 1 ? 2 : 1)} of GDP vs ${pctS(yu, l, yu < 1 ? 2 : 1)}).`;
}
