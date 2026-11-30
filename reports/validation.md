# Validación del pipeline

Validación: 10/10 OK, 3 avisos

| Comprobación | Resultado | Detalle |
|---|---|---|
| IGAE Σ divisiones = TOTAL | OK | 1995–último |
| IGAE Σ grupos = división | OK | todas |
| IGAE GF0108 = 0 en S13 | OK |  |
| Eurostat Σ divisiones/grupos (todos los países) | OK |  |
| IGAE = Eurostat MIO_NAC (España, hasta 2023) | OK | diferencia máxima 0.0 M€ |
| Deflactor ES rebasado: 2025 = 100 | OK |  |
| Real 2025 = nominal 2025 (ES) | OK |  |
| %PIB recalculado vs publicado: sin errores de unidades | OK | máx. 1.63 p.p. (CY 2024); 898 comparaciones |
| PPS por habitante calculado (ES) | OK | 31 años |
| Agregado EU27_2020 presente | OK |  |

## Avisos

- 2024: IGAE (revisado) ≠ Eurostat (versión anterior) para España; diferencia máxima 6572 M€ por partida, total +121 M€. Ver reports/igae_vs_eurostat.csv.
- Último año IGAE 2025 ≠ Eurostat 2024 para España.
- %PIB: 19 país-año difieren > 0.35 p.p. del publicado por Eurostat (versión de PIB más reciente en nama_10_gdp): CY 2024: 36.67 vs 38.3, LU 2025: 48.09 vs 49.1, DK 2024: 46.4 vs 47.3, LT 2022: 37.38 vs 36.5, CY 2023: 39.78 vs 40.6, LT 2020: 41.48 vs 42.3, LV 2024: 44.81 vs 45.6, HR 2024: 47.26 vs 48.0, SK 2024: 46.81 vs 47.5, AT 2024: 54.54 vs 55.2, DE 2024: 48.77 vs 49.4, LT 2023: 36.59 vs 37.2, LU 2024: 46.23 vs 46.8, DE 2021: 50.25 vs 50.7, HR 2023: 45.9 vs 46.3, DE 2020: 50.72 vs 51.1, LT 2024: 39.02 vs 39.4, DE 2023: 47.74 vs 48.1, HR 2021: 47.84 vs 48.2
