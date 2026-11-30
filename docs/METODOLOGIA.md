# Metodología

Borrador técnico. La versión divulgativa para el sitio se redactará a partir de este documento.

## 1. Qué medimos

- **Gasto total de las Administraciones Públicas (S13)** según las cuentas nacionales SEC 2010 (`na_item = TE`), clasificado por funciones COFOG (10 divisiones, 69 grupos).
- **Consolidado:** las transferencias entre administraciones (Estado, CCAA, CCLL, Seguridad Social) se eliminan. Por eso los subsectores no se suman: en 2024 su suma excede al total en unos 250.000 M€, casi todo en GF0108.
- **No** es presupuesto, ni ejecución presupuestaria, ni contratación pública. Ingresos, déficit y deuda quedan fuera; los intereses de la deuda (GF0107) sí son gasto.

## 2. Fuentes

| Uso | Fuente | Serie |
|---|---|---|
| España (apertura, A, B) | IGAE, `COFOG_A_AAPP.xlsx` | 1995–2025P, en millones de euros (peseta a 166,386) |
| Europa (C, D), España incluida | Eurostat `gov_10a_exp`, `unit=MIO_NAC`, `sector=S13`, `na_item=TE` | 1995–2024 (según el país) |
| PIB y deflactor | Eurostat `nama_10_gdp`: `B1GQ`, `CP_MNAC` y `PD20_NAC` | –2025 |
| Población | Eurostat `nama_10_pe`: `POP_NC` | –2025 |
| PPP | Eurostat `prc_ppp_ind_1`: PPP del PIB, UE27_2020 = 1 | –2025 |
| Contexto | véase DATA_AUDIT.md | |

Para España, el PIB, el deflactor y la población salen de Eurostat (idénticos a los del INE en 2024–2025, verificado), para que España y Europa usen la misma versión. Cada ejecución del pipeline registra la fecha de descarga y la marca `updated` de cada tabla en `data/sources.lock.json`.

## 3. Métricas

Notación: `G` = gasto nominal en moneda nacional (millones), `Y` = PIB nominal, `D_t` = deflactor del PIB (índice), `P` = población media anual, `PPP` = paridad del PIB (moneda nacional por PPS).

| # | Métrica | Fórmula |
|---|---|---|
| 1 | Real (euros de 2025) | `G_t × D_2025 / D_t` |
| 2 | % PIB | `100 × G_t / Y_t` (las dos de la misma versión de datos) |
| 3 | Real por habitante | `G_t × (D_2025 / D_t) / P_t` |
| 4 | Nominal | `G_t` |
| 5 | Nominal por habitante | `G_t / P_t` |
| 6 | % del total | `100 × G_cat,t / G_TOTAL,t` |
| 7 | PPS por habitante | `G_t / PPP_t / P_t` |

- **Rebase del deflactor:** `D'_t = 100 × D_t / D_2025`, aplicado a la serie publicada (PD20). El año base cambia la escala, no las tasas de crecimiento. Test: el gasto real de 2025 es igual al nominal de 2025.
- **Comparaciones internacionales:** cada país usa su propio deflactor para su serie real. Los euros constantes nacionales **no** son comparables entre países; para eso está el PPS. Países fuera del euro: la serie real se calcula en moneda nacional y se muestra como índice o crecimiento, no en euros.
- **PPS:** el gasto en moneda nacional se divide por la PPP del PIB en moneda nacional por PPS, para que las unidades sean coherentes. Advertencia: es una paridad de toda la economía y no refleja los precios relativos de los servicios públicos.
- **Índice 100:** `100 × X_t / X_base` sobre la métrica elegida (por defecto, real).
- **UE27:** solo el agregado oficial EU27_2020 de Eurostat (desde 2010). Nunca promedios simples de los países.

## 4. Descomposición del cambio (B4)

Entre los años `a` y `b`, en la métrica elegida (real por defecto):
- `Δ_c = X_c,b − X_c,a`, `Δ_T = Σ Δ_c`
- variación relativa `= Δ_c / X_c,a`
- cambio en p.p. de PIB o del total `= share_c,b − share_c,a` (siempre "p.p.", nunca "%")
- contribución al cambio total `= Δ_c / Δ_T` (puede ser < 0 o > 100%)
- contribución en p.p. al crecimiento total `= Δ_c / X_T,a × 100` (siempre bien definida)
- si `|Δ_T / X_T,a| < 1%`: se ocultan las contribuciones en % de Δ_T y se muestran solo Δ_c y la contribución en p.p.

## 5. Datos ausentes y provisionales

- Ausente ≠ cero. Los flags `m` y los huecos se muestran como "sin dato"; nada se interpola ni se estima.
- Las rupturas de serie (`b`) se señalan en tooltips y fichas.
- Las cifras provisionales (`p`, `P`) se marcan visualmente (trazo discontinuo o patrón) y en el texto.
- Los rankings y cortes transversales usan un único año de referencia común; los países sin dato aparecen al final como "sin dato".

## 6. Diferencias IGAE ↔ Eurostat

- 1999 en adelante: idénticas en la versión auditada.
- 1995–1998: Eurostat MIO_EUR usa tipos ECU (≈ +2%); MIO_NAC coincide con IGAE. Por eso usamos MIO_NAC.
- Tras la publicación de IGAE 2025P puede haber revisiones de años anteriores aún no recogidas por Eurostat. El pipeline genera `reports/igae_vs_eurostat.csv` y la metodología lo explica.
- Publicación de IGAE del 30-11-2026 (1995–2025P): 1995–2023 siguen idénticos a Eurostat; 2024 pasa de provisional a definitivo y se reclasifica entre grupos (p. ej. GF0101 +6.572 M€, GF0106 −4.153 M€, GF0409 −1.817 M€), con el total casi igual (+121 M€, +0,02 %). Eurostat aún tiene la versión anterior de 2024, así que en las secciones europeas (C, D) España 2024 usa esa versión. La validación exige coincidencia exacta hasta el penúltimo año común y deja el último como aviso.

## 7. Contexto político e interpretación

- Bandas por presidente del Gobierno; los años de transición se marcan como mixtos.
- El gasto consolidado incluye todas las administraciones: los cambios no se atribuyen al Gobierno central.
- Lenguaje descriptivo ("durante", "entre"), nunca causal.
- Las rectas de tendencia en D1 son descriptivas (MCO, sin ponderar, sobre los países visibles) y no indican un nivel "correcto" de gasto.

## 8. Validaciones del pipeline

- Σ divisiones = TOTAL y Σ grupos = división (tolerancia de redondeo) para cada país y año.
- Solo S13; GF0108 = 0 en S13.
- % PIB recalculado frente a `PC_GDP` publicado (diferencia acotada y explicada por la versión de datos).
- Deflactor rebasado: `D'_2025 = 100`; real 2025 = nominal 2025.
- Per cápita y PPS: unidades coherentes (moneda nacional, millones → unidades).
- IGAE frente a Eurostat para España, por año y división.
- EU27 = código oficial EU27_2020.
- Contribuciones: Σ Δ_c = Δ_T; Σ contribuciones = 100% cuando Δ_T ≠ 0.
- Inventario de huecos por país, categoría y año, exportado como metadato de disponibilidad.
