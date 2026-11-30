/** Contexto temporal (sección B5). Solo hechos fechados y con fuente; sin valoraciones.
 *  Presidentes: fechas de los reales decretos de nombramiento (BOE), tomadas de la base de datos
 *  de «Por decreto» (decreto_ley/data/clean/gobiernos.csv). Acontecimientos: decreto_ley/data/manual/eventos.csv
 *  salvo el Mecanismo de Recuperación (Reglamento (UE) 2021/241). */
import type { Lang } from "../i18n";

export interface Term { id: string; name: string; party: string; start: string; end: string | null; source: string }
export interface Event { id: string; es: string; en: string; start: string; end: string; source: string }

export const TERMS: Term[] = [
  { id: "gonzalez", name: "González", party: "PSOE", start: "1982-12-01", end: "1996-05-03", source: "BOE-A-1982-31635" },
  { id: "aznar", name: "Aznar", party: "PP", start: "1996-05-04", end: "2004-04-15", source: "BOE-A-1996-9942" },
  { id: "zapatero", name: "Rodríguez Zapatero", party: "PSOE", start: "2004-04-16", end: "2011-12-19", source: "BOE-A-2004-6855" },
  { id: "rajoy", name: "Rajoy", party: "PP", start: "2011-12-20", end: "2018-05-31", source: "BOE-A-2011-19861" },
  { id: "sanchez", name: "Sánchez", party: "PSOE", start: "2018-06-01", end: null, source: "BOE-A-2018-7400" },
];

export const EVENTS: Event[] = [
  { id: "gran_recesion", es: "Crisis financiera", en: "Financial crisis", start: "2008-07-01", end: "2009-12-31", source: "AEE, Comité de Fechado del Ciclo Económico Español" },
  { id: "deuda", es: "Crisis de deuda soberana", en: "Sovereign debt crisis", start: "2010-05-10", end: "2012-07-26", source: "BCE" },
  { id: "covid", es: "COVID-19 (estados de alarma)", en: "COVID-19 (states of alarm)", start: "2020-03-14", end: "2021-05-08", source: "BOE: RD 463/2020, RD 926/2020" },
  { id: "mrr", es: "Fondos de recuperación UE", en: "EU recovery funds", start: "2021-02-19", end: "2026-12-31", source: "Reglamento (UE) 2021/241" },
];

/** Fecha → posición continua en años (2018-06-01 → 2018,41). */
export function yearPos(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  const start = Date.UTC(y, 0, 1), end = Date.UTC(y + 1, 0, 1);
  return y + (Date.UTC(y, m - 1, d) - start) / (end - start);
}

/** Años en los que hubo cambio de presidente: con datos anuales son «mixtos» y no se asignan a nadie. */
export const TRANSITION_YEARS = TERMS.slice(1).map((t) => Number(t.start.slice(0, 4)));

/** Color habitual de cada partido (solo como tinte suave de fondo en las bandas de presidentes). */
export const PARTY_COLOR: Record<string, string> = { PSOE: "#E30613", PP: "#1D84CE" };

export const termLabel = (t: Term) => `${t.name} (${t.party})`;
export const eventLabel = (e: Event, lang: Lang) => e[lang];
