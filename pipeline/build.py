"""Pipeline completo: descarga → limpieza → métricas → validación → export a public/data.

Uso:
    python3 -I -m pipeline.build            # usa la caché de data/raw si existe
    ATG_HTTP_MODE=refresh python3 -I -m pipeline.build   # vuelve a descargar todo
"""
from __future__ import annotations

import csv
import json
import sys
from datetime import date
from pathlib import Path

from . import eurostat, fetch, geo, igae, metrics, sources, validate
from .http import RAW, ROOT

PUBLIC = ROOT / "public" / "data"
REPORTS = ROOT / "reports"
DIVISIONS = [f"GF{i:02d}" for i in range(1, 11)]
HIDDEN = {"GF0108"}  # transferencias entre administraciones: 0 en el consolidado S13


# ----------------------------------------------------------------------------- carga

def load_tables() -> dict[str, eurostat.Table]:
    return {n: eurostat.parse_tsv(RAW / "eurostat" / f"{n}.tsv.gz") for n in sources.EUROSTAT}


def cofog_labels_en() -> dict[str, str]:
    out = {}
    for line in (RAW / "eurostat" / "cofog99_en.tsv").read_text(encoding="utf-8").splitlines():
        if "\t" in line:
            k, v = line.split("\t", 1)
            out[k.strip()] = v.strip()
    return out


def categories(labels_es: dict[str, str], labels_en: dict[str, str], codes: set[str]) -> list[dict]:
    cats = []
    for code in sorted(codes, key=lambda c: (c != "TOTAL", c)):
        if code in HIDDEN:
            continue
        level = 0 if code == "TOTAL" else (1 if len(code) == 4 else 2)
        parent = None if level == 0 else ("TOTAL" if level == 1 else code[:4])
        cats.append({"code": code, "level": level, "parent": parent,
                     "es": labels_es.get(code, labels_en.get(code, code)),
                     "en": labels_en.get(code, code)})
    return cats


# ------------------------------------------------------------------------ macro por país

def macro(t: dict[str, eurostat.Table], g: str, base_year: int) -> dict:
    """Moneda, PIB, deflactor rebasado, población y PPP de un país, en una misma moneda."""
    gdp_nac = t["nama_10_gdp"].values(unit="CP_MNAC", na_item="B1GQ", geo=g)
    pd_nac = t["nama_10_gdp"].values(unit="PD20_NAC", na_item="B1GQ", geo=g)
    exp_nac = t["gov_10a_exp"].values(unit="MIO_NAC", sector="S13", cofog99="TOTAL",
                                      na_item="TE", geo=g)
    if gdp_nac and pd_nac and exp_nac:
        cur, gdp, pdx = "NAC", gdp_nac, pd_nac
    else:
        cur = "EUR"
        gdp = t["nama_10_gdp"].values(unit="CP_MEUR", na_item="B1GQ", geo=g)
        pdx = t["nama_10_gdp"].values(unit="PD20_EUR", na_item="B1GQ", geo=g)
    pop = {y: v * 1000.0 for y, v in
           t["nama_10_pe"].values(unit="THS_PER", na_item="POP_NC", geo=g).items()}
    ppp = t["prc_ppp_ind_1"].values(indic_ppp="PPP_EU27_2020", ppp_cat18="GDP", geo=g)
    if g == "EU27_2020" and not ppp:
        # Por definición, 1 PPS = 1 euro para el agregado UE27.
        ppp = {y: 1.0 for y in gdp}
    deflator_base = base_year if base_year in pdx else None
    defl = metrics.rebase(pdx, base_year) if deflator_base else {}
    return {"currency": cur, "gdp": gdp, "deflator": defl, "pop": pop, "ppp": ppp,
            "deflator_base": deflator_base}


def expenditure(t: dict[str, eurostat.Table], g: str, cur: str) -> tuple[dict, dict]:
    """Gasto S13 por código COFOG y flags (p, b…) de Eurostat."""
    unit = "MIO_NAC" if cur == "NAC" else "MIO_EUR"
    vals: dict[str, dict[int, float]] = {}
    flags: dict[str, dict[int, str]] = {}
    tab = t["gov_10a_exp"]
    for key, obs in tab.series.items():
        u, sector, code, item, gg = key
        if gg != g or u != unit or sector != "S13" or item != "TE":
            continue
        vals[code] = {y: v for y, (v, _f) in obs.items() if v is not None}
        fl = {y: f for y, (v, f) in obs.items() if f}
        if fl:
            flags[code] = fl
    return vals, flags


# --------------------------------------------------------------------------- export

def arr(series: dict[int, float], years: list[int], nd: int) -> list:
    return [round(series[y], nd) if y in series else None for y in years]


def write_json(path: Path, obj) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    path.write_text(txt, encoding="utf-8")
    return len(txt.encode())


def csv_safe(v):
    """Escapa celdas que una hoja de cálculo podría interpretar como fórmula."""
    if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + v
    return v


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        for r in rows:
            w.writerow([csv_safe(x) for x in r])


METRIC_ND = {"real": 1, "pct_gdp": 3, "real_pc": 1, "nominal": 1, "nominal_pc": 1,
             "pct_total": 3, "pps_pc": 1}


def run(mode: str | None = None) -> int:
    base = sources.BASE_YEAR
    print("1/5 Descarga")
    lock = fetch.run(mode)
    print("2/5 Lectura")
    t = load_tables()
    ig = igae.parse(RAW / "igae" / "COFOG_A_AAPP.xlsx")
    labels_en = cofog_labels_en()
    codes = set(ig["values"]) - HIDDEN
    cats = categories(ig["labels_es"], labels_en, codes)

    print("3/5 Métricas")
    # España (IGAE + macro Eurostat)
    es_macro = macro(t, "ES", base)
    es_years = [y for y in ig["years"] if y >= sources.FIRST_YEAR]
    es_nom = {c: ig["values"][c] for c in codes}
    es_metrics = {c: metrics.metrics_for(es_nom[c], es_nom["TOTAL"], es_macro["gdp"],
                                         es_macro["deflator"], es_macro["pop"], es_macro["ppp"])
                  for c in codes}

    # Europa (Eurostat)
    eu: dict[str, dict] = {}
    for g in sources.GEOS:
        m = macro(t, g, base)
        vals, flags = expenditure(t, g, m["currency"])
        if not vals:
            continue
        eu[g] = {"macro": m, "values": vals, "flags": flags}
    eu_years = sorted({y for g in eu.values() for s in g["values"].values() for y in s})
    # Año común de referencia: último año con dato TOTAL para todos los países no agregados
    countries = [g for g in eu if g != "EU27_2020"]
    latest = {g: max(eu[g]["values"].get("TOTAL", {0: 0})) for g in eu}
    eu_ref_year = min(latest[g] for g in countries)

    print("4/5 Validación")
    report = validate.run_all(ig=ig, es_macro=es_macro, es_metrics=es_metrics, eu=eu,
                              tables=t, base=base, divisions=DIVISIONS)
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / "validation.md").write_text(report.markdown(), encoding="utf-8")
    write_csv(REPORTS / "igae_vs_eurostat.csv", ["year", "code", "igae", "eurostat", "diff", "diff_pct"],
              report.igae_vs_eurostat)

    print("5/5 Export")
    sizes = {}
    vintage = {
        "igae_updated": ig.get("updated"), "igae_edition": ig.get("edition"),
        "eurostat_updated": {k: v.get("updated") for k, v in lock["eurostat"].items()
                             if isinstance(v, dict) and "updated" in v},
        "built": date.today().isoformat(),
    }
    meta = {
        "base_year": base,
        "spain": {"source": "IGAE", "years": [es_years[0], es_years[-1]],
                  "provisional": [y for y in es_years if ig["provisional"].get(y)]},
        "europe": {"source": "Eurostat gov_10a_exp", "years": [eu_years[0], eu_years[-1]],
                   "reference_year": eu_ref_year, "latest": latest},
        "categories": cats,
        "geos": [{"code": g, "es": geo.NAMES[g][0], "en": geo.NAMES[g][1],
                  "iso2": geo.ISO2.get(g), "aggregate": g in sources.AGGREGATES,
                  "currency": eu[g]["macro"]["currency"]} for g in sources.GEOS if g in eu],
        "excluded_geos": {"UK": "No disponible en Eurostat gov_10a_exp / nama_10_gdp"},
        "vintage": vintage,
        "sources": {k: {"url": v["url"], "table": v.get("table")}
                    for k, v in lock["eurostat"].items()} | {
            "igae_cofog": {"url": sources.IGAE["COFOG_A_AAPP.xlsx"], "page": sources.IGAE_PAGE}},
        "validation": report.summary(),
    }
    sizes["meta.json"] = write_json(PUBLIC / "meta.json", meta)

    macro_years = list(range(sources.FIRST_YEAR, base + 1))
    spain = {
        "years": es_years,
        "provisional": [bool(ig["provisional"].get(y)) for y in es_years],
        "macro": {"years": macro_years,
                  "gdp": arr(es_macro["gdp"], macro_years, 1),
                  "deflator": arr(es_macro["deflator"], macro_years, 4),
                  "pop": arr(es_macro["pop"], macro_years, 0),
                  "ppp": arr(es_macro["ppp"], macro_years, 6)},
        "nominal": {c: arr(es_nom[c], es_years, 1) for c in sorted(codes)},
    }
    sizes["spain.json"] = write_json(PUBLIC / "spain.json", spain)

    def eu_obj(code_filter):
        out = {"years": eu_years, "geos": {}}
        for g, d in eu.items():
            m = d["macro"]
            prov = sorted({y for fl in d["flags"].values() for y, f in fl.items() if "p" in f})
            brk = sorted({y for fl in d["flags"].values() for y, f in fl.items() if "b" in f})
            out["geos"][g] = {
                "currency": m["currency"],
                "gdp": arr(m["gdp"], eu_years, 1), "deflator": arr(m["deflator"], eu_years, 4),
                "pop": arr(m["pop"], eu_years, 0), "ppp": arr(m["ppp"], eu_years, 6),
                "provisional": prov, "breaks": brk,
                "nominal": {c: arr(s, eu_years, 1) for c, s in sorted(d["values"].items())
                            if code_filter(c) and c not in HIDDEN},
            }
        return out
    sizes["europe.json"] = write_json(PUBLIC / "europe.json",
                                      eu_obj(lambda c: c == "TOTAL" or len(c) == 4))
    sizes["europe_groups.json"] = write_json(PUBLIC / "europe_groups.json",
                                             eu_obj(lambda c: len(c) == 6))
    sizes["context.json"] = write_json(PUBLIC / "context.json", context(t, eu_years))

    # CSV descargables (formato largo con las siete métricas)
    lab = {c["code"]: c for c in cats}
    mnames = list(METRIC_ND)
    rows = []
    for c in sorted(codes):
        for y in es_years:
            rows.append([y, c, lab[c]["es"], lab[c]["en"],
                         "P" if ig["provisional"].get(y) else ""] +
                        [round(es_metrics[c][m][y], METRIC_ND[m]) if y in es_metrics[c][m] else ""
                         for m in mnames])
    write_csv(PUBLIC / "csv" / "espana_gasto_cofog.csv",
              ["year", "cofog", "label_es", "label_en", "flag"] + mnames, rows)
    rows = []
    for g, d in eu.items():
        m = d["macro"]
        tot = d["values"].get("TOTAL", {})
        for c, s in sorted(d["values"].items()):
            if c in HIDDEN:
                continue
            mm = metrics.metrics_for(s, tot, m["gdp"], m["deflator"], m["pop"], m["ppp"])
            for y in sorted(s):
                rows.append([g, y, c, m["currency"], d["flags"].get(c, {}).get(y, "")] +
                            [round(mm[k][y], METRIC_ND[k]) if y in mm[k] else "" for k in mnames])
    write_csv(PUBLIC / "csv" / "europa_gasto_cofog.csv",
              ["geo", "year", "cofog", "currency", "flag"] + mnames, rows)

    for k, v in sizes.items():
        print(f"  {k}: {v/1024:.0f} KB")
    print(report.summary_text())
    return 0 if report.ok else 1


# --------------------------------------------------------------------------- contexto

CONTEXT = {
    # id: (tabla, selector, unidad, descripción es, descripción en)
    "pop65": ("demo_pjanind", {"indic_de": "PC_Y65_MAX"}, "%", "Población de 65 y más años", "Population aged 65+"),
    "pop80": ("demo_pjanind", {"indic_de": "PC_Y80_MAX"}, "%", "Población de 80 y más años", "Population aged 80+"),
    "pop0_17": ("demo_pjanind", {"indic_de": "PC_Y0_17"}, "%", "Población de 0 a 17 años", "Population aged 0–17"),
    "oldage_dep": ("demo_pjanind", {"indic_de": "OLDDEP1"}, "%", "Tasa de dependencia de mayores", "Old-age dependency ratio"),
    "fertility": ("demo_find", {"indic_de": "TOTFERRT"}, "hijos por mujer", "Tasa de fecundidad", "Fertility rate"),
    "unemployment": ("une_rt_a", {"age": "Y15-74", "unit": "PC_ACT", "sex": "T"}, "%", "Tasa de paro (15–74)", "Unemployment rate (15–74)"),
    "health_private": ("hlth_sha11_hf", None, "%", "Gasto sanitario de financiación privada", "Privately financed health spending"),
    "debt": ("gov_10dd_edpt1", {"unit": "PC_GDP", "sector": "S13", "na_item": "GD"}, "% PIB", "Deuda pública", "Government debt"),
    "home_own": ("ilc_lvho02", {"rskpovth": "TOTAL", "hhcomp": "TOTAL", "tenure": "OWN", "unit": "PC"}, "%", "Población en vivienda en propiedad", "Population living in owner-occupied housing"),
    "housing_overburden": ("ilc_lvho07a", {"unit": "PC", "rskpovth": "TOTAL", "age": "TOTAL", "sex": "T"}, "%", "Sobrecarga por coste de la vivienda", "Housing cost overburden rate"),
    "density": ("demo_r_d3dens", {"unit": "PER_KM2"}, "hab./km²", "Densidad de población", "Population density"),
    "gdp_pc_pps": ("nama_10_pc", {"unit": "CP_PPS_EU27_2020_HAB", "na_item": "B1GQ"}, "PPS", "PIB por habitante (PPS)", "GDP per capita (PPS)"),
}


def context(t: dict[str, eurostat.Table], years: list[int]) -> dict:
    yrs = list(range(years[0], max(years[-1], sources.BASE_YEAR) + 1))
    out = {"years": yrs, "indicators": {}}
    for ind, (tab, sel, unit, es, en) in CONTEXT.items():
        data = {}
        for g in sources.GEOS:
            if ind == "health_private":
                hf2 = t[tab].values(unit="PC_CHE", icha11_hf="HF2", geo=g)
                hf3 = t[tab].values(unit="PC_CHE", icha11_hf="HF3", geo=g)
                s = {y: hf2[y] + hf3[y] for y in hf2 if y in hf3}
            else:
                s = t[tab].values(**sel, geo=g)
            if s:
                data[g] = arr(s, yrs, 2)
        out["indicators"][ind] = {"table": tab, "unit": unit, "es": es, "en": en, "values": data}
    return out


if __name__ == "__main__":
    sys.exit(run())
