import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CoreData } from "../data";
import { useLang, useT } from "../i18n";
import { DIVISIONS, colorVar } from "../lib/cofog";
import { eur, num, pct, signed } from "../lib/format";
import { useReducedMotion } from "../lib/hooks";
import { SpainSeries } from "../lib/metrics";

/** Cuenta hacia arriba una vez (≈1,6 s). Con «reducir movimiento» muestra el valor final. */
function useCountUp(target: number, run: boolean, ms = 1600): number {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce || !run ? target : 0);
  useEffect(() => {
    if (reduce || !run) { setV(target); return; }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      setV(target * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, reduce, ms]);
  return v;
}

/** Cifra cortada en franjas horizontales proporcionales al peso de cada función.
 *  El SVG se recorta a la altura de las cifras (sin ascendentes ni descendentes) para que las franjas
 *  ocupen exactamente el alto de los números. */
function BandedFigure({ text, finalText, bands, label }: { text: string; finalText: string; bands: { code: string; share: number }[]; label: string }) {
  const measure = useRef<SVGTextElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  const FS = 200, BASE = 200, CAP = 0.715 * FS; // altura de las cifras en Bricolage ≈ 0,715 em
  useLayoutEffect(() => {
    const m = () => { const b = measure.current?.getBBox(); if (b && b.width) setBox({ x: b.x, w: b.width }); };
    m();
    document.fonts?.ready.then(m);
  }, [finalText]);
  let acc = 0;
  const stops = bands.flatMap((b) => {
    const a = acc; acc += b.share;
    return [<stop key={b.code + "a"} offset={a} stopColor={colorVar(b.code)} />, <stop key={b.code + "b"} offset={acc} stopColor={colorVar(b.code)} />];
  });
  return (
    <svg className="banded" role="img" aria-label={label}
      viewBox={box ? `${box.x - 2} ${BASE - CAP - 2} ${box.w + 4} ${CAP + 4}` : `0 ${BASE - CAP} 1000 ${CAP}`}
      preserveAspectRatio="xMinYMid meet">
      <defs>
        <linearGradient id="bandgrad" gradientUnits="userSpaceOnUse" x1="0" y1={BASE - CAP} x2="0" y2={BASE}>{stops}</linearGradient>
      </defs>
      <text ref={measure} x="0" y={BASE} fontSize={FS} className="banded-text" visibility="hidden" aria-hidden="true">{finalText}</text>
      <text x="0" y={BASE} fontSize={FS} className="banded-text" fill="url(#bandgrad)" aria-hidden="true">{text}</text>
    </svg>
  );
}

export function Opening({ data }: { data?: CoreData }) {
  const t = useT(), lang = useLang();
  const s = useMemo(() => (data ? new SpainSeries(data.spain) : null), [data]);
  const base = data?.meta.base_year ?? 2025;
  const y = s?.last ?? 0;
  const total = s?.nominal("TOTAL", y) ?? 0;
  const count = useCountUp(total, !!s);
  const bands = useMemo(() => {
    if (!s) return [];
    return DIVISIONS.map((c) => ({ code: c, share: (s.nominal(c, y) ?? 0) / total })).sort((a, b) => b.share - a.share);
  }, [s, y, total]);

  if (!s || !data) {
    return (
      <section className="opening" id="inicio" aria-labelledby="titulo">
        <h1 id="titulo" className="display">{t.titulo}</h1>
        <p className="lema">{t.lema}</p>
      </section>
    );
  }
  const yLabel = `${y}${s.isProvisional(y) ? ` (${t.provisional})` : ""}`;
  const pctGdp = s.value("TOTAL", y, "pct_gdp");
  const realPc = s.value("TOTAL", y, "real_pc");
  const chPrev = s.change("TOTAL", y - 1, y, "real");
  const ch19 = y > 2019 ? s.change("TOTAL", 2019, y, "real") : null;
  const secs = ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365) * 86400;
  const perSecond = (total * 1e6) / secs;

  return (
    <section className="opening" id="inicio" aria-labelledby="titulo">
      <h1 id="titulo" className="title-row display">{t.titulo}</h1>
      <p className="lema">{t.lema}</p>
      <div className="headline">
        <p className="kicker">{t.apertura.kicker(yLabel)}</p>
        <div className="figure-row">
          <BandedFigure text={num(count, lang)} finalText={num(total, lang)} bands={bands}
            label={`${num(total, lang)} ${t.apertura.total}`} />
          <span className="unit display">{lang === "es" ? "M€" : "€m"}</span>
        </div>
        <p className="explain">{t.apertura.explica}</p>
      </div>
      <dl className="stats">
        {pctGdp != null && <div><dt>{t.apertura.pib}</dt><dd className="display">{pct(pctGdp, lang)}</dd></div>}
        {realPc != null && <div><dt>{t.apertura.porHab(base)}</dt><dd className="display">{eur(realPc, lang)}</dd></div>}
        {chPrev != null && <div><dt>{t.apertura.frente(y - 1)}</dt><dd className="display">{signed(chPrev, lang)}{lang === "es" ? " %" : "%"}</dd></div>}
        <div><dt>{t.apertura.porSegundo}</dt><dd className="display">{eur(Math.round(perSecond / 100) * 100, lang)}</dd></div>
      </dl>
      {ch19 != null && <p className="since">{t.apertura.desde(`${signed(ch19, lang)}${lang === "es" ? " %" : "%"}`, 2019)}</p>}
      <a className="to-a" href="#en-que">{t.apertura.verDestino}
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </a>
    </section>
  );
}
