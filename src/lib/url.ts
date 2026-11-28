import { useCallback, useEffect, useState } from "react";

/** Estado compartible en la URL (?clave=valor). Se usa replaceState para no llenar el historial;
 *  un evento «querychange» avisa a quien dependa de location.search (p. ej. el selector de idioma). */
export const QUERY_EVENT = "querychange";

export function readParam(search: string, key: string): string | null {
  return new URLSearchParams(search).get(key);
}

export function writeParam(search: string, key: string, value: string | null): string {
  const p = new URLSearchParams(search);
  if (value === null || value === "") p.delete(key);
  else p.set(key, value);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function setParam(key: string, value: string | null): void {
  const search = writeParam(location.search, key, value);
  if (search === location.search) return;
  history.replaceState(history.state, "", `${location.pathname}${search}${location.hash}`);
  dispatchEvent(new Event(QUERY_EVENT));
}

/** useState sincronizado con un parámetro de la URL. `parse` valida el valor leído;
 *  el valor por defecto no se escribe en la URL para mantenerla corta. */
export function useParam<T extends string>(key: string, fallback: T, parse: (v: string) => T | null = (v) => v as T) {
  const read = useCallback(() => {
    const raw = readParam(location.search, key);
    return (raw !== null && parse(raw)) || fallback;
  }, [key, fallback, parse]);
  const [value, setValue] = useState<T>(read);
  useEffect(() => {
    const f = () => setValue(read());
    addEventListener(QUERY_EVENT, f);
    addEventListener("popstate", f);
    return () => { removeEventListener(QUERY_EVENT, f); removeEventListener("popstate", f); };
  }, [read]);
  const set = useCallback((v: T) => { setValue(v); setParam(key, v === fallback ? null : v); }, [key, fallback]);
  return [value, set] as const;
}

/** Re-renderiza cuando cambia la URL (para enlaces que la conservan). */
export function useLocationTick(): void {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((x) => x + 1);
    addEventListener(QUERY_EVENT, f);
    addEventListener("hashchange", f);
    return () => { removeEventListener(QUERY_EVENT, f); removeEventListener("hashchange", f); };
  }, []);
}
