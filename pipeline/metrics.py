"""Cálculo de las siete métricas de gasto (véase docs/METODOLOGIA.md §3).

Todas las funciones trabajan sobre diccionarios {año: valor}. Un año sin alguno de los
datos necesarios no produce valor (nunca se rellena).
"""
from __future__ import annotations

from typing import Dict, Optional

Series = Dict[int, float]


def rebase(index: Series, base_year: int) -> Series:
    """Rebasa un índice de precios a base_year = 100."""
    if base_year not in index:
        raise ValueError(f"El deflactor no tiene el año base {base_year}")
    b = index[base_year]
    return {y: 100.0 * v / b for y, v in index.items()}


def _div(a: Optional[float], b: Optional[float]) -> Optional[float]:
    if a is None or b is None or b == 0:
        return None
    return a / b


def metrics_for(nominal: Series, total: Series, gdp: Series, deflator_rebased: Series,
                pop: Series, ppp: Series) -> Dict[str, Series]:
    """nominal/total/gdp en millones de moneda; pop en personas; deflactor base=100;
    ppp en moneda nacional por PPS. Devuelve un dict métrica -> serie."""
    out: Dict[str, Series] = {k: {} for k in
                              ("real", "pct_gdp", "real_pc", "nominal", "nominal_pc",
                               "pct_total", "pps_pc")}
    for y, g in nominal.items():
        out["nominal"][y] = g
        d = deflator_rebased.get(y)
        p = pop.get(y)
        real = _div(g * 100.0, d) if d else None
        if real is not None:
            out["real"][y] = real
            if p:
                out["real_pc"][y] = real * 1e6 / p
        v = _div(100.0 * g, gdp.get(y))
        if v is not None:
            out["pct_gdp"][y] = v
        if p:
            out["nominal_pc"][y] = g * 1e6 / p
        v = _div(100.0 * g, total.get(y))
        if v is not None:
            out["pct_total"][y] = v
        q = ppp.get(y)
        if q and p:
            out["pps_pc"][y] = g * 1e6 / q / p
    return out


def contributions(start: Dict[str, float], end: Dict[str, float], near_zero: float = 0.01):
    """Descomposición del cambio entre dos años (METODOLOGIA §4).

    start/end: {categoría: valor} de categorías que suman el total.
    Devuelve dict con delta total, por categoría: delta, rel, pp (contribución en p.p. al
    crecimiento total) y share_of_change (None si el cambio total es casi nulo)."""
    t0 = sum(start.values())
    t1 = sum(end.values())
    dt = t1 - t0
    small = t0 == 0 or abs(dt / t0) < near_zero
    rows = {}
    for c in start:
        d = end[c] - start[c]
        rows[c] = {
            "delta": d,
            "rel": d / start[c] if start[c] else None,
            "pp": 100.0 * d / t0 if t0 else None,
            "share_of_change": None if small else d / dt,
        }
    return {"total_start": t0, "total_end": t1, "delta": dt, "near_zero": small,
            "categories": rows}
