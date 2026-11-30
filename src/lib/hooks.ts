import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function useMedia(query: string): boolean {
  const [m, setM] = useState(() => typeof matchMedia !== "undefined" && matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const f = () => setM(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [query]);
  return m;
}

export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

/** Ancho de un elemento (ResizeObserver). */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  // Medida síncrona antes del primer pintado (evita un fotograma a ancho por defecto).
  useLayoutEffect(() => { const el = ref.current; if (el) setW(Math.round(el.getBoundingClientRect().width)); }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Alto de un elemento (ResizeObserver). */
export function useHeight<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setH(Math.round(e.contentRect.height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, h];
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Interpola suavemente un vector de números hacia `target` (misma longitud). */
export function useTween(target: number[], ms = 600, enabled = true): number[] {
  const [cur, setCur] = useState(target);
  const from = useRef(target);
  const curRef = useRef(target);
  curRef.current = cur;
  const key = target.join(",");
  useEffect(() => {
    if (!enabled || from.current.length !== target.length) { from.current = target; setCur(target); return; }
    const start = performance.now();
    const a = curRef.current;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms), e = ease(t);
      const v = target.map((b, i) => (a[i] ?? b) + (b - (a[i] ?? b)) * e);
      setCur(v);
      if (t < 1) raf = requestAnimationFrame(step); else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ms, enabled]);
  return cur;
}

/** Recorre los años automáticamente. Devuelve [reproduciendo, alternar]. */
export function usePlayback(years: number[], year: number, setYear: (y: number) => void, stepMs = 900): [boolean, () => void] {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const i = years.indexOf(year);
    if (i >= years.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setYear(years[i + 1]), stepMs);
    return () => clearTimeout(t);
  }, [playing, year, years, setYear, stepMs]);
  const toggle = () => {
    if (!playing && years.indexOf(year) >= years.length - 1) setYear(years[0]);
    setPlaying((p) => !p);
  };
  return [playing, toggle];
}
