import type { Lang } from "../i18n";

/** Agrupa miles con el separador del idioma (también números de 4 cifras, como en la prensa). */
export function num(v: number, lang: Lang, digits = 0): string {
  const neg = v < 0;
  const [int, dec] = Math.abs(v).toFixed(digits).split(".");
  const sep = lang === "es" ? "." : ",";
  const dsep = lang === "es" ? "," : ".";
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return (neg ? "−" : "") + grouped + (dec ? dsep + dec : "");
}

/** Variación con signo explícito: +3,4 / −1,2 */
export const signed = (v: number, lang: Lang, digits = 1) => (v > 0 ? "+" : v === 0 ? "±" : "") + num(v, lang, digits);

export const pct = (v: number, lang: Lang, digits = 1) => `${num(v, lang, digits)}${lang === "es" ? " %" : "%"}`;

/** Puntos porcentuales: nunca se confunden con %. */
export const pp = (v: number, lang: Lang, digits = 1) => `${signed(v, lang, digits)} ${lang === "es" ? "p.p." : "pp"}`;

/** Millones de euros con la unidad más legible: «725.001 M€» o «725 mil M€». */
export function eurM(v: number, lang: Lang, mode: "full" | "short" = "full"): string {
  if (mode === "short" && Math.abs(v) >= 1000) {
    return lang === "es" ? `${num(v / 1000, lang, 1)} mil M€` : `€${num(v / 1000, lang, 1)}bn`;
  }
  return lang === "es" ? `${num(v, lang)} M€` : `€${num(v, lang)}m`;
}

export const eur = (v: number, lang: Lang, digits = 0) => (lang === "es" ? `${num(v, lang, digits)} €` : `€${num(v, lang, digits)}`);
