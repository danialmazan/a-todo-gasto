/** Descomposición del cambio entre dos años (METODOLOGIA §4); espejo de pipeline/metrics.py::contributions. */
export interface ChangeRow { code: string; start: number; end: number; delta: number; rel: number | null; pp: number | null; shareOfChange: number | null }
export interface ChangeResult { totalStart: number; totalEnd: number; delta: number; rel: number | null; nearZero: boolean; rows: ChangeRow[] }

export const NEAR_ZERO = 0.01; // |Δ total| < 1 % → no se muestran contribuciones en % del cambio

export function decompose(start: Record<string, number>, end: Record<string, number>, nearZero = NEAR_ZERO): ChangeResult {
  const codes = Object.keys(start).filter((c) => c in end);
  const t0 = codes.reduce((s, c) => s + start[c], 0);
  const t1 = codes.reduce((s, c) => s + end[c], 0);
  const dt = t1 - t0;
  const small = t0 === 0 || Math.abs(dt / t0) < nearZero;
  const rows = codes.map((c) => {
    const d = end[c] - start[c];
    return {
      code: c, start: start[c], end: end[c], delta: d,
      rel: start[c] ? (100 * d) / start[c] : null,
      pp: t0 ? (100 * d) / t0 : null,
      shareOfChange: small ? null : (100 * d) / dt,
    };
  });
  return { totalStart: t0, totalEnd: t1, delta: dt, rel: t0 ? (100 * dt) / t0 : null, nearZero: small, rows };
}

export const PRESET_STARTS = [1995, 2000, 2007, 2010, 2014, 2019, 2020];
