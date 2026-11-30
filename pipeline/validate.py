"""Validaciones del pipeline (METODOLOGIA §8). Cada comprobación añade un resultado."""
from __future__ import annotations

from dataclasses import dataclass, field

TOL_SUM = 1.5       # millones: tolerancia absoluta de redondeo para sumas
TOL_SUM_REL = 1e-4  # tolerancia relativa (monedas con cifras grandes, p. ej. NOK)
TOL_PCT_WARN = 0.35  # p.p.: diferencia %PIB recalculado vs publicado que se lista como aviso
TOL_PCT_FAIL = 3.0   # p.p.: por encima, probable error de unidades → fallo


@dataclass
class Report:
    checks: list[tuple[str, bool, str]] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    igae_vs_eurostat: list[list] = field(default_factory=list)

    def add(self, name: str, ok: bool, detail: str = "") -> None:
        self.checks.append((name, ok, detail))

    @property
    def ok(self) -> bool:
        return all(ok for _n, ok, _d in self.checks)

    def summary(self) -> dict:
        return {"checks": len(self.checks), "failed": sum(not ok for _n, ok, _d in self.checks),
                "warnings": len(self.warnings)}

    def summary_text(self) -> str:
        s = self.summary()
        return (f"Validación: {s['checks'] - s['failed']}/{s['checks']} OK, "
                f"{s['warnings']} avisos" + ("" if self.ok else "  ← HAY FALLOS (reports/validation.md)"))

    def markdown(self) -> str:
        lines = ["# Validación del pipeline", "", self.summary_text(), "",
                 "| Comprobación | Resultado | Detalle |", "|---|---|---|"]
        for n, ok, d in self.checks:
            lines.append(f"| {n} | {'OK' if ok else '**FALLO**'} | {d} |")
        if self.warnings:
            lines += ["", "## Avisos", ""] + [f"- {w}" for w in self.warnings]
        return "\n".join(lines) + "\n"


def _sum_check(values: dict, parent: str, children: list[str]):
    bad = []
    for y, v in values.get(parent, {}).items():
        kids = [values[c][y] for c in children if c in values and y in values[c]]
        if len(kids) != len([c for c in children if c in values]):
            continue  # hay huecos: se informa aparte
        if kids and abs(sum(kids) - v) > max(TOL_SUM, TOL_SUM_REL * abs(v)):
            bad.append((y, round(sum(kids) - v, 1)))
    return bad


def run_all(ig, es_macro, es_metrics, eu, tables, base, divisions) -> Report:
    r = Report()
    iv = ig["values"]

    # 1. IGAE: divisiones suman el total; grupos suman su división
    bad = _sum_check(iv, "TOTAL", divisions)
    r.add("IGAE Σ divisiones = TOTAL", not bad, f"{len(bad)} años con diferencia" if bad else "1995–último")
    bad_g = []
    for d in divisions:
        kids = [c for c in iv if len(c) == 6 and c.startswith(d)]
        bad_g += [(d, *b) for b in _sum_check(iv, d, kids)]
    r.add("IGAE Σ grupos = división", not bad_g, str(bad_g[:5]) if bad_g else "todas")
    r.add("IGAE GF0108 = 0 en S13", all(v == 0 for v in iv.get("GF0108", {}).values()))

    # 2. Eurostat: sumas por país
    fails = []
    gaps = 0
    for g, d in eu.items():
        vals = d["values"]
        b = _sum_check(vals, "TOTAL", divisions)
        if b:
            fails.append((g, b[:2]))
        for dv in divisions:
            kids = [c for c in vals if len(c) == 6 and c.startswith(dv)]
            b = _sum_check(vals, dv, kids)
            if b:
                fails.append((g, dv, b[:2]))
        for c in divisions:
            gaps += sum(1 for y in vals.get("TOTAL", {}) if y not in vals.get(c, {}))
    r.add("Eurostat Σ divisiones/grupos (todos los países)", not fails, str(fails[:4]) if fails else "")
    if gaps:
        r.warnings.append(f"Eurostat: {gaps} pares país-año con TOTAL pero sin alguna división (se muestran como 'sin dato').")

    # 3. IGAE vs Eurostat (España, MIO_NAC)
    # El último año común puede diferir si IGAE ha publicado una revisión (p. ej. 2024P → 2024A)
    # que Eurostat aún no ha incorporado: eso es un aviso. Los años anteriores deben coincidir.
    es = eu["ES"]["values"]
    igae_last = max(iv["TOTAL"])
    eu_last = max(es["TOTAL"])
    common_last = min(igae_last, eu_last)
    maxdiff = maxdiff_last = 0.0
    for c in sorted(iv):
        if c not in es:
            continue
        for y, v in sorted(iv[c].items()):
            e = es[c].get(y)
            if e is None:
                continue
            diff = v - e
            if y == common_last:
                maxdiff_last = max(maxdiff_last, abs(diff))
            else:
                maxdiff = max(maxdiff, abs(diff))
            if abs(diff) > 0.5 or c in ("TOTAL",) + tuple(divisions):
                r.igae_vs_eurostat.append([y, c, v, e, round(diff, 1),
                                           round(100 * diff / e, 3) if e else ""])
    r.add(f"IGAE = Eurostat MIO_NAC (España, hasta {common_last - 1})", maxdiff <= TOL_SUM,
          f"diferencia máxima {maxdiff:.1f} M€")
    if maxdiff_last > TOL_SUM:
        tot_i, tot_e = iv["TOTAL"].get(common_last), es["TOTAL"].get(common_last)
        r.warnings.append(
            f"{common_last}: IGAE (revisado) ≠ Eurostat (versión anterior) para España; diferencia máxima "
            f"{maxdiff_last:.0f} M€ por partida, total {tot_i - tot_e:+.0f} M€. Ver reports/igae_vs_eurostat.csv.")
    if igae_last != eu_last:
        r.warnings.append(f"Último año IGAE {igae_last} ≠ Eurostat {eu_last} para España.")

    # 4. Deflactor y precios constantes
    for g, d in eu.items():
        m = d["macro"]
        if m["deflator_base"] is None:
            r.add(f"Deflactor {g} tiene {base}", False, "sin año base: serie real no disponible")
    r.add(f"Deflactor ES rebasado: {base} = 100", abs(es_macro["deflator"][base] - 100) < 1e-9)
    tot = es_metrics["TOTAL"]
    yb = [y for y in tot["real"] if y == base]
    if yb:
        r.add(f"Real {base} = nominal {base} (ES)", abs(tot["real"][base] - tot["nominal"][base]) < 1e-6)
    else:
        r.warnings.append(f"IGAE aún no tiene {base}: el gasto real se expresa en euros de {base} "
                          f"pero el último año observado es {max(tot['nominal'])}.")

    # 5. %PIB recalculado vs publicado (Eurostat PC_GDP)
    exp = tables["gov_10a_exp"]
    diffs = []
    for g, d in eu.items():
        m = d["macro"]
        pub = exp.values(unit="PC_GDP", sector="S13", cofog99="TOTAL", na_item="TE", geo=g)
        for y, p in pub.items():
            v = d["values"].get("TOTAL", {}).get(y)
            if v is None or y not in m["gdp"]:
                continue
            ours = 100 * v / m["gdp"][y]
            diffs.append((abs(ours - p), g, y, round(ours, 2), p))
    diffs.sort(reverse=True)
    worst = diffs[0] if diffs else (0.0, None, None, None, None)
    r.add("%PIB recalculado vs publicado: sin errores de unidades", worst[0] <= TOL_PCT_FAIL,
          f"máx. {worst[0]:.2f} p.p. ({worst[1]} {worst[2]}); {len(diffs)} comparaciones")
    big = [x for x in diffs if x[0] > TOL_PCT_WARN]
    if big:
        r.warnings.append(
            f"%PIB: {len(big)} país-año difieren > {TOL_PCT_WARN} p.p. del publicado por Eurostat "
            "(versión de PIB más reciente en nama_10_gdp): "
            + ", ".join(f"{g} {y}: {o} vs {p}" for _d, g, y, o, p in big))

    # 6. Unidades y cobertura macro
    for g, d in eu.items():
        m = d["macro"]
        yrs = d["values"].get("TOTAL", {})
        miss = [y for y in yrs if y not in m["gdp"] or y not in m["pop"]]
        if miss:
            r.warnings.append(f"{g}: sin PIB o población para {miss[:5]}")
        if not m["ppp"]:
            r.warnings.append(f"{g}: sin PPP (no habrá PPS por habitante)")
    pc = es_metrics["TOTAL"]["pps_pc"]
    r.add("PPS por habitante calculado (ES)", bool(pc), f"{len(pc)} años")

    # 7. Agregado oficial
    r.add("Agregado EU27_2020 presente", "EU27_2020" in eu)
    return r
