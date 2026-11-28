import { useId } from "react";
import { useT } from "../i18n";
import { ICON_PATHS, divisionOf } from "../lib/cofog";

/** Control segmentado (radio). La opción activa se marca dentro del propio control. */
export function Seg<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { id: T; label: string; title?: string }[]; onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <span className="ctl-label" id={id}>{label}</span>
      <div className="seg" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={o.id === value} title={o.title}
            onClick={() => onChange(o.id)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function YearControl({ years, year, onChange, playing, onToggle }: {
  years: number[]; year: number; onChange: (y: number) => void; playing: boolean; onToggle: () => void;
}) {
  const t = useT();
  const id = useId();
  return (
    <div className="ctl year-ctl">
      <label className="ctl-label" htmlFor={id}>{t.a.anio}</label>
      <button type="button" className="play" onClick={onToggle} aria-label={playing ? t.a.pausa : t.a.reproducir} aria-pressed={playing}>
        {playing
          ? <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zM11 4h3v12h-3z" fill="currentColor" /></svg>
          : <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor" /></svg>}
      </button>
      <input id={id} type="range" min={years[0]} max={years[years.length - 1]} step={1} value={year}
        onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={String(year)} />
      <output htmlFor={id} className="year-out">{year}</output>
    </div>
  );
}

export function CatIcon({ code, className = "cat-icon" }: { code: string; className?: string }) {
  const d = divisionOf(code);
  if (!d) return null;
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON_PATHS[d]} /></svg>
  );
}

export function ProvisionalTag() {
  const t = useT();
  return <span className="prov" title={t.a.provisionalTitle}>{t.provisional}</span>;
}
