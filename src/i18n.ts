import { createContext, useContext } from "react";

export type Lang = "es" | "en";
export const LangCtx = createContext<Lang>("es");
export const useLang = () => useContext(LangCtx);

export type SectionId = "en-que" | "cambio" | "europa" | "contexto" | "metodologia";

const es = {
  titulo: "A todo gasto",
  lema: "Cuánto gastan las Administraciones Públicas en España, en qué y cómo se compara con Europa",
  idioma: "Idioma",
  tema: "Cambiar entre tema claro y oscuro",
  irArriba: "A todo gasto: volver al principio",
  secciones: "Secciones",
  cargando: "Cargando datos…",
  error: "No se han podido cargar los datos. Recarga la página para intentarlo de nuevo.",
  sec: {
    "en-que": { corto: "En qué", titulo: "¿En qué gastamos?" },
    cambio: { corto: "Cambio", titulo: "¿Cómo hemos cambiado?" },
    europa: { corto: "Europa", titulo: "España frente a Europa" },
    contexto: { corto: "Contexto", titulo: "El contexto importa" },
    metodologia: { corto: "Método", titulo: "Metodología y datos" },
  } satisfies Record<SectionId, { corto: string; titulo: string }>,
  pie: "Datos: IGAE y Eurostat.",
  fuentes: "Metodología y fuentes",
  actualizado: (d: string) => `Datos consultados el ${d}.`,
  provisional: "provisional",
  enConstruccion: "Sección en construcción.",
  apertura: {
    kicker: (y: string) => `En ${y}, las Administraciones Públicas de España gastaron`,
    total: "millones de euros",
    explica: "Es el gasto de todas las administraciones (Estado, comunidades autónomas, ayuntamientos y Seguridad Social) sin contar dos veces lo que se transfieren entre sí. Cada franja de color es una de las diez grandes funciones del gasto.",
    pib: "del PIB",
    porHab: (b: number) => `por habitante, en euros de ${b}`,
    frente: (y: number) => `en términos reales frente a ${y}`,
    porSegundo: "cada segundo, de media",
    desde: (v: string, y: number) => `${v} en términos reales desde ${y}.`,
    verDestino: "Ver en qué se gasta",
  },
  a: {
    intro: "El grosor de cada flujo es proporcional al gasto. Pulsa una función para ver en qué se divide y abrir su ficha.",
    introMovil: "Toca una función para ver en qué se divide y abrir su ficha.",
    anio: "Año",
    reproducir: "Reproducir la evolución año a año",
    pausa: "Pausar",
    metrica: "Medida",
    provisionalTitle: "Dato provisional: puede revisarse en próximas publicaciones",
    volver: "Volver a todas las funciones",
    otros: (n: number) => `Otros (${n} grupos)`,
    total: "Total",
    cien: "Cada 100 € de gasto público",
    fichaTotal: "Gasto público total",
    escala: {
      real: (b: number) => `La altura total compara el gasto real de cada año (euros de ${b}) con el máximo de la serie.`,
      pct_gdp: "La altura total compara el gasto en % del PIB de cada año con el máximo de la serie.",
      real_pc: "La altura total compara el gasto real por habitante de cada año con el máximo de la serie.",
      c100: "Reparto de cada 100 € de gasto: la altura total no cambia entre años.",
    },
    dePib: "del PIB",
    porHab: "por habitante",
  },
  m: {
    real: { label: "Euros constantes", short: "Real", desc: (b: number) => `Gasto en euros de ${b}, descontada la inflación con el deflactor del PIB.` },
    pct_gdp: { label: "% del PIB", short: "% PIB", desc: () => "Gasto en porcentaje del producto interior bruto del mismo año." },
    real_pc: { label: "Por habitante", short: "Por hab.", desc: (b: number) => `Gasto real dividido entre la población media del año, en euros de ${b}.` },
    nominal: { label: "Euros corrientes", short: "Nominal", desc: () => "Gasto en euros de cada año, sin descontar la inflación." },
    nominal_pc: { label: "Por habitante (corrientes)", short: "Por hab. nominal", desc: () => "Gasto nominal dividido entre la población media del año." },
    pct_total: { label: "% del gasto total", short: "% total", desc: () => "Peso en el gasto público total del mismo año." },
    pps_pc: { label: "PPS por habitante", short: "PPS/hab.", desc: () => "Gasto por habitante en estándares de poder adquisitivo (UE27 = 1 euro), para comparar entre países." },
    c100: { label: "Cada 100 €", short: "Cada 100 €", desc: () => "Cuántos euros de cada 100 de gasto público van a cada función." },
  },
  ficha: {
    cerrar: "Cerrar ficha",
    parteDe: (d: string) => `Parte de ${d}`,
    oficial: "Nombre oficial",
    cifras: (y: string) => `Cifras de ${y}`,
    evolucion: (b: number) => `Evolución del gasto real (euros de ${b})`,
    cambios: "Cambios en términos reales",
    frente: (y: number) => `Desde ${y}`,
    peso: "Peso en el total",
    ue: (y: number) => `Frente a la UE27 (${y}, % del PIB)`,
    ueSin: "Sin dato comparable para la UE27.",
    espana: "España",
    ue27: "UE27",
    fuente: (y: string) => `Fuente: IGAE (España) y Eurostat (UE27, PIB, deflactor, población). ${y}.`,
    pp: "p.p.",
  },
};

type Dict = typeof es;

const en: Dict = {
  titulo: "A todo gasto",
  lema: "How much Spain's public administrations spend, on what, and how it compares with Europe",
  idioma: "Language",
  tema: "Switch between light and dark theme",
  irArriba: "A todo gasto: back to top",
  secciones: "Sections",
  cargando: "Loading data…",
  error: "The data could not be loaded. Reload the page to try again.",
  sec: {
    "en-que": { corto: "What on", titulo: "What do we spend on?" },
    cambio: { corto: "Change", titulo: "How has it changed?" },
    europa: { corto: "Europe", titulo: "Spain and Europe" },
    contexto: { corto: "Context", titulo: "Context matters" },
    metodologia: { corto: "Method", titulo: "Methodology and data" },
  },
  pie: "Data: IGAE and Eurostat.",
  fuentes: "Methodology and sources",
  actualizado: (d: string) => `Data retrieved ${d}.`,
  provisional: "provisional",
  enConstruccion: "Section under construction.",
  apertura: {
    kicker: (y: string) => `In ${y}, Spain's public administrations spent`,
    total: "million euros",
    explica: "This is the spending of every administration (central government, regions, local councils and Social Security) without counting twice what they transfer to each other. Each colour band is one of the ten main spending functions.",
    pib: "of GDP",
    porHab: (b: number) => `per person, in ${b} euros`,
    frente: (y: number) => `in real terms vs ${y}`,
    porSegundo: "every second, on average",
    desde: (v: string, y: number) => `${v} in real terms since ${y}.`,
    verDestino: "See what it is spent on",
  },
  a: {
    intro: "Each flow is as thick as the spending it carries. Click a function to see how it splits and open its card.",
    introMovil: "Tap a function to see how it splits and open its card.",
    anio: "Year",
    reproducir: "Play the year-by-year evolution",
    pausa: "Pause",
    metrica: "Measure",
    provisionalTitle: "Provisional figure: it may be revised in future releases",
    volver: "Back to all functions",
    otros: (n: number) => `Other (${n} groups)`,
    total: "Total",
    cien: "Every €100 of public spending",
    fichaTotal: "Total public spending",
    escala: {
      real: (b: number) => `The overall height compares each year's real spending (${b} euros) with the highest in the series.`,
      pct_gdp: "The overall height compares each year's spending as a % of GDP with the highest in the series.",
      real_pc: "The overall height compares each year's real spending per person with the highest in the series.",
      c100: "How every €100 of spending is split: the overall height does not change between years.",
    },
    dePib: "of GDP",
    porHab: "per person",
  },
  m: {
    real: { label: "Constant euros", short: "Real", desc: (b: number) => `Spending in ${b} euros, adjusted for inflation with the GDP deflator.` },
    pct_gdp: { label: "% of GDP", short: "% GDP", desc: () => "Spending as a percentage of gross domestic product in the same year." },
    real_pc: { label: "Per person", short: "Per person", desc: (b: number) => `Real spending divided by the year's average population, in ${b} euros.` },
    nominal: { label: "Current euros", short: "Nominal", desc: () => "Spending in each year's euros, not adjusted for inflation." },
    nominal_pc: { label: "Per person (current)", short: "Nominal per person", desc: () => "Nominal spending divided by the year's average population." },
    pct_total: { label: "% of total spending", short: "% total", desc: () => "Share of total public spending in the same year." },
    pps_pc: { label: "PPS per person", short: "PPS/person", desc: () => "Spending per person in purchasing power standards (EU27 = 1 euro), for comparing countries." },
    c100: { label: "Every €100", short: "Every €100", desc: () => "How many euros of every €100 of public spending go to each function." },
  },
  ficha: {
    cerrar: "Close card",
    parteDe: (d: string) => `Part of ${d}`,
    oficial: "Official name",
    cifras: (y: string) => `Figures for ${y}`,
    evolucion: (b: number) => `Real spending over time (${b} euros)`,
    cambios: "Changes in real terms",
    frente: (y: number) => `Since ${y}`,
    peso: "Share of total",
    ue: (y: number) => `Compared with the EU27 (${y}, % of GDP)`,
    ueSin: "No comparable EU27 figure.",
    espana: "Spain",
    ue27: "EU27",
    fuente: (y: string) => `Source: IGAE (Spain) and Eurostat (EU27, GDP, deflator, population). ${y}.`,
    pp: "pp",
  },
};

export const DICT: Record<Lang, Dict> = { es, en };
export const useT = () => DICT[useLang()];
export const SECTION_IDS = Object.keys(es.sec) as SectionId[];

export function fmtDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const months = lang === "es"
    ? ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return lang === "es" ? `${d} de ${months[m - 1]} de ${y}` : `${d} ${months[m - 1]} ${y}`;
}
