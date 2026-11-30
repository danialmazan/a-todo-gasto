import type { GeoInfo } from "../data";
import type { Lang } from "../i18n";
import { AGG } from "../lib/europe";

const base = import.meta.env.BASE_URL;

/** Bandera circular (circle-flags, MIT); la UE27 usa la bandera de la UE. */
export function Flag({ geo, size = 18 }: { geo: GeoInfo | undefined; size?: number }) {
  if (!geo) return null;
  if (geo.code === AGG) return <img className="flag" src={`${base}flags/eu.svg`} width={size} height={size} alt="" loading="lazy" decoding="async" />;
  if (!geo.iso2) {
    return (
      <svg className="flag agg" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.2" />
      </svg>
    );
  }
  return <img className="flag" src={`${base}flags/${geo.iso2.toLowerCase()}.svg`} width={size} height={size} alt="" loading="lazy" decoding="async" />;
}

export const geoName = (geos: GeoInfo[], code: string, lang: Lang) => geos.find((g) => g.code === code)?.[lang] ?? code;
