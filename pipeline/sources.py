"""Registro de fuentes oficiales: URLs exactas y filtros."""
from __future__ import annotations

EUROSTAT_SDMX = "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1"
EUROSTAT_META = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data"
IGAE_DOCS = (
    "https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/"
    "ContabilidadNacional/Publicaciones/Documents"
)
IGAE_PAGE = (
    "https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/"
    "ContabilidadNacional/Publicaciones/Paginas/iacogofseries.aspx"
)


def eurostat_url(code: str, key: str, start: int = 1995) -> str:
    return (f"{EUROSTAT_SDMX}/data/{code}/{key}"
            f"?format=TSV&compressed=true&startPeriod={start}")


# name -> (tabla, clave SDMX, descripción)
EUROSTAT = {
    # Gasto COFOG, total AAPP (S13), gasto total (TE). Todas las funciones y países.
    "gov_10a_exp": ("gov_10a_exp", "A.MIO_NAC+MIO_EUR+PC_GDP.S13..TE.",
                    "Gasto de las AAPP por funciones (COFOG)"),
    "gov_10a_main": ("gov_10a_main", "A.MIO_NAC+MIO_EUR+PC_GDP.S13.TE.",
                     "Gasto total de las AAPP (control)"),
    "nama_10_gdp": ("nama_10_gdp", "A.CP_MNAC+CP_MEUR+PD20_NAC+PD20_EUR.B1GQ.",
                    "PIB a precios corrientes y deflactor (2020=100)"),
    "nama_10_pe": ("nama_10_pe", "A.THS_PER.POP_NC.",
                   "Población media anual (cuentas nacionales)"),
    "nama_10_pc": ("nama_10_pc", "A.CP_PPS_EU27_2020_HAB.B1GQ.",
                   "PIB por habitante en PPS"),
    "prc_ppp_ind_1": ("prc_ppp_ind_1", "A.PPP_EU27_2020.GDP.",
                      "Paridades de poder de compra del PIB (UE27=1)"),
    # Contexto
    "demo_pjanind": ("demo_pjanind", "A.PC_Y65_MAX+PC_Y80_MAX+PC_Y0_17+OLDDEP1.",
                     "Indicadores de estructura de población (1 de enero)"),
    "demo_find": ("demo_find", "A.TOTFERRT.", "Tasa de fecundidad"),
    "une_rt_a": ("une_rt_a", "A.Y15-74.PC_ACT.T.", "Tasa de paro 15-74"),
    "hlth_sha11_hf": ("hlth_sha11_hf", "A.PC_CHE.HF1+HF2+HF3.",
                      "Gasto sanitario corriente por régimen de financiación"),
    "gov_10dd_edpt1": ("gov_10dd_edpt1", "A.PC_GDP.S13.GD.", "Deuda pública (% PIB)"),
    "ilc_lvho02": ("ilc_lvho02", "A.TOTAL.TOTAL.OWN.PC.", "Propiedad de la vivienda"),
    "ilc_lvho07a": ("ilc_lvho07a", "A.PC.TOTAL.TOTAL.T.",
                    "Tasa de sobrecarga por coste de la vivienda"),
    "demo_r_d3dens": ("demo_r_d3dens", "A.PER_KM2.", "Densidad de población"),
}

# Ficheros xlsx de IGAE (COFOG, serie histórica anual). Solo el total AAPP (S13).
IGAE = {
    "COFOG_A_AAPP.xlsx": f"{IGAE_DOCS}/AAPP_A/COFOG_A_AAPP.xlsx",
}

COFOG_LABELS_EN = f"{EUROSTAT_SDMX}/codelist/ESTAT/COFOG99/latest?format=TSV&lang=en"

# Países: UE27 + agregado oficial + EFTA con datos (Reino Unido no está en Eurostat).
EU27 = ["AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR", "HR", "HU",
        "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI", "SK"]
EFTA = ["NO", "CH", "IS"]
AGGREGATES = ["EU27_2020"]
GEOS = EU27 + EFTA + AGGREGATES

BASE_YEAR = 2025
FIRST_YEAR = 1995
