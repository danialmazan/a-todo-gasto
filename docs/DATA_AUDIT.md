# Auditoría de datos (2026-11-28)

Muestras descargadas e inspeccionadas el 2026-11-28 (scratchpad temporal; el pipeline volverá a descargarlas en `data/raw`).
**V** = verificado en los datos reales. **A** = supuesto, pendiente de confirmar.

## Matriz de cobertura

| Fuente | Desglose | Años | Último | Uso |
|---|---|---|---|---|
| IGAE COFOG xlsx, S13 y subsectores | 10 divisiones × 69 grupos × operaciones SEC | 1995–2024P | 2024P; **2025P previsto el 30-11-2026** | España: apertura, A, B |
| IGAE detalle por CCAA | 17 CCAA × divisiones × operaciones SEC | 2012–2024P | 2024P | Extensión (no v1) |
| Eurostat `gov_10a_exp`, ES | S13 + 4 subsectores × divisiones × grupos × operaciones | 1995–2024 | 2024p | C, D |
| Eurostat `gov_10a_exp`, EU27_2020 / EA | con grupos | 2010–2024 | 2024 | Referencia C, D |
| Eurostat `gov_10a_exp`, resto de países | grupos desde 1995 / 2000 / 2001 / 2010 según el país | hasta 2024 | 2024 (LU 2025) | C, D |
| Eurostat `gov_10a_main`, ES | TE total, sin funciones | 1995–2025 | 2025 | Control del total 2025 |
| Eurostat `nama_10_gdp` | PIB (CP_MNAC, CP_MEUR), deflactor (PD20_NAC/EUR) | 1995–2025 | 2025p | % PIB, precios constantes |
| Eurostat `nama_10_pe` | población media (POP_NC) | –2025 | 2025p | Per cápita |
| Eurostat `prc_ppp_ind_1` | PPP del PIB (UE27 = 1) | 1995–2025 | 2025 | PPS |
| AMECO UUTG | solo total | 1995–2027 (previsión) | — | No se usa (no hay pre-1995 para ES) |

## Hechos clave (V)

### Eurostat `gov_10a_exp`
- URL: `https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/gov_10a_exp?format=TSV&compressed=true`. Actualizado el 2026-10-21.
- Tamaño: 16,9 MB gz / 243 MB TSV. Orden de claves: `freq,unit,sector,cofog99,na_item,geo` (los filtros necesitan las 6 posiciones).
- Unidades: MIO_EUR, MIO_NAC, PC_GDP, PC_TOT (este último no existe para TOTAL). Total = `cofog99=TOTAL`, `na_item=TE`.
- 80 códigos COFOG: TOTAL, GF01–GF10 y 69 grupos.
- España, 1995–2024, todos los sectores, divisiones y grupos; 2024 con flag `p`. GF01..GF10 suman exactamente TOTAL; los grupos suman su división.
- ES S13 TE (M€): 2023 = 680.225 (sanidad 98.630; protección social 277.327; 45,4% PIB); 2024p = 725.001 (sanidad 102.942; protección social 297.532).
- 34 geos: los países UE27, EU27_2020, EA19/20/21, CH, IS, NO. **Reino Unido ausente.** Agregados desde 2010; IS desde 1998; SK desde 2010.
- Grupos tardíos: desde 2001 BE, EL, FI, IT, LV, MT, PL, RO, SE; desde 2000 DE, LT, IS; desde 2010 SK y agregados. Grupos parciales: BG (51–61/69), LT (65–67), PT (64–66).
- Flags vistos: `p`, `m` (siempre con valor ausente), `b` (FI 2015). Ningún `e`.

### Subsectores (motivo de excluir la sección E)
- 2024: S1311+S1312+S1313+S1314 = 975.653 frente a S13 = 725.001. Diferencia 250.652, de la que 247.759 es GF0108 (transferencias entre niveles de gobierno), que vale 0 en S13.
- España no informa D7_S131x / D4_S1311 / D9_S1311 en Eurostat, así que no se puede consolidar entre subsectores con Eurostat.

### IGAE
- Páginas: `https://www.igae.pap.hacienda.gob.es/sitios/igae/es-ES/Contabilidad/ContabilidadNacional/Publicaciones/Paginas/iacogofseries.aspx` (series) e `iacogof.aspx` (informe).
- Ficheros, todos en `.../Publicaciones/Documents/`: `AAPP_A/COFOG_A_AAPP.xlsx`, `AACC-A/COFOG_A_AACC.xlsx`, `CCAA-A/COFOG_A_CCAA.xlsx`, `CCLL-A/COFOG_A_CCLL.xlsx`, `AASS-A/COFOG_A_AASS.xlsx`. Una hoja por año (1995–2024P), con grupos/divisiones × operaciones SEC. "SEC 2010. Revisión Estadística 2024", actualizado el 28/11/2025.
- Detalle por CCAA: `CCAA-A/COFOG_A_Detalle_CCAA_{2012..2024}.xlsx` (solo divisiones; sin Ceuta ni Melilla).
- **Coincidencia con Eurostat exacta desde 1999.** En 1995–1998, IGAE = Eurostat MIO_NAC (peseta al tipo fijo 166,386), mientras que Eurostat MIO_EUR usa tipos ECU (1995: 203.062 frente a 207.280).
- Calendario: "COFOG… y detalle por CCAA" (2025P) previsto el **30-11-2026**.

### PIB, deflactor, población, PPP
- `nama_10_gdp` actualizado el 2026-11-27. ES PD20_EUR: 2023 = 114,075; 2024 = 117,558p; 2025 = 121,141p. PIB CP_MEUR: 2023 = 1.496.277; 2024 = 1.598.588p; 2025 = 1.690.012p (coincide con INE, tabla 82284).
- Población: `demo_pjan` ES 1-1-2025 = 49.128.297; `nama_10_pe` 2025 = 49.362,34 miles (p).
- `prc_ppp_ind` parece congelada (última actualización 2025-07-10). Usar `prc_ppp_ind_1` (actualizada el 2026-07-09): ES PPP del PIB 2024 = 0,896184; 2025 = 0,897152.
- `gov_10a_main` ES TE 2025 = 766.296 (45,3% PIB).

### Antes de 1995
- AMECO (ESA 2010) empieza en 1995 para España. Las series anteriores (SEC79/95, BBVA/Ivie, Comín) no son comparables (A, sin verificar). **Decisión: empezar en 1995.**

### Indicadores de contexto (ES, último año)

| Indicador | Tabla | Valor | Años |
|---|---|---|---|
| % población 65+ | `demo_pjanind` PC_Y65_MAX | 20,7 | 2025 |
| % población 80+ | `demo_pjanind` PC_Y80_MAX | 6,2 | 2025 |
| % población 0–17 | `demo_pjanind` PC_Y0_17 | 16,2 | 2025 |
| Tasa de dependencia de mayores | `demo_pjanind` OLDDEP1 | 31,2 | 1960–2025 |
| Fecundidad | `demo_find` TOTFERRT | 1,1 | 1971–2024 |
| Paro 15–74 | `une_rt_a` | 10,5 (UE 6,0) | 2009–2025 |
| % privado del gasto sanitario | `hlth_sha11_hf` HF2+HF3 | ≈ 27,8 | 2024 |
| Deuda % PIB | `gov_10dd_edpt1` GD | 100,5 | 2025 |
| Propiedad de vivienda | `ilc_lvho02` | 73,6 (UE 68,5) | 2025 |
| Sobrecarga por coste de vivienda | `ilc_lvho07a` | 7,2 (UE 7,6) | 2025 |
| Densidad | `demo_r_d3dens` | 97,2 hab/km² | 2024 |

## Tamaños

- Datos brutos: ≈ 35 MB gz (≈ 300 MB sin comprimir). Lejos del umbral de 1 GB.
- Frontend: S13 TE de todos los geos en 3 unidades ≈ 433 KB gz; objetivo < 1 MB gz en total, con carga diferida por sección (A).

## Problemas metodológicos

1. Los subsectores no se consolidan entre sí → solo S13.
2. Euros antes de 1999 → usar MIO_NAC / IGAE para España.
3. Versiones de datos distintas (PC_GDP 2024 = 45,5 frente a 45,35 con el PIB actual) → recalcular con una sola versión.
4. Reino Unido ausente; agregados UE desde 2010.
5. COFOG 2025 solo vía IGAE 2025P (Eurostat ≈ febrero de 2027, A).
6. `prc_ppp_ind` congelada → `prc_ppp_ind_1`.
7. Defensa COFOG ≠ gasto OTAN.
8. Grupos incompletos (BG, LT, PT) o tardíos (12 países).

## Calendario (A)

- Eurostat COFOG: publicación anual hacia finales de febrero (año t−2 para la mayoría), con revisiones hacia abril y octubre.
- IGAE COFOG: año t−1 provisional a finales de noviembre; informe PDF hacia febrero.
