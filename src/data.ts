import { useEffect, useState } from "react";

/** Tipos de los ficheros generados por el pipeline (public/data). */
export interface Category { code: string; level: 0 | 1 | 2; parent: string | null; es: string; en: string }
export interface GeoInfo { code: string; es: string; en: string; iso2: string | null; aggregate: boolean; currency: "NAC" | "EUR" }
export interface Meta {
  base_year: number;
  spain: { source: string; years: [number, number]; provisional: number[] };
  europe: { source: string; years: [number, number]; reference_year: number; latest: Record<string, number> };
  categories: Category[];
  geos: GeoInfo[];
  vintage: { igae_updated: string; igae_edition: string; built: string; eurostat_updated: Record<string, string> };
  sources: Record<string, { url: string; table?: string; page?: string }>;
  validation: { checks: number; failed: number; warnings: number };
}
type Arr = (number | null)[];
export interface Spain {
  years: number[];
  provisional: boolean[];
  macro: { years: number[]; gdp: Arr; deflator: Arr; pop: Arr; ppp: Arr };
  nominal: Record<string, Arr>;
}
export interface EuropeGeo {
  currency: "NAC" | "EUR"; gdp: Arr; deflator: Arr; pop: Arr; ppp: Arr;
  provisional: number[]; breaks: number[]; nominal: Record<string, Arr>;
}
export interface Europe { years: number[]; geos: Record<string, EuropeGeo> }
export interface Context {
  years: number[];
  indicators: Record<string, { table: string; unit: string; es: string; en: string; values: Record<string, Arr> }>;
}

export interface CoreData { meta: Meta; spain: Spain }

const base = import.meta.env.BASE_URL;
const cache = new Map<string, Promise<unknown>>();

/** Carga (una vez) un fichero de public/data. */
export function loadJSON<T>(name: string): Promise<T> {
  if (!cache.has(name)) {
    cache.set(name, fetch(`${base}data/${name}`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(name) as Promise<T>;
}

/** Datos imprescindibles para la apertura y la sección A (≈ 35 KB). Europa y contexto se cargan al acercarse. */
export function useCore(): { data?: CoreData; error?: string } {
  const [state, setState] = useState<{ data?: CoreData; error?: string }>({});
  useEffect(() => {
    let alive = true;
    Promise.all([loadJSON<Meta>("meta.json"), loadJSON<Spain>("spain.json")])
      .then(([meta, spain]) => alive && setState({ data: { meta, spain } }))
      .catch((e: Error) => alive && setState({ error: e.message }));
    return () => { alive = false; };
  }, []);
  return state;
}

/** Carga diferida: empieza cuando `when` es verdadero. */
export function useLazy<T>(name: string, when: boolean): T | undefined {
  const [v, setV] = useState<T>();
  useEffect(() => {
    if (!when) return;
    let alive = true;
    loadJSON<T>(name).then((d) => alive && setV(d)).catch(() => { /* la sección muestra su propio aviso */ });
    return () => { alive = false; };
  }, [name, when]);
  return v;
}
