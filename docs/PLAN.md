# A todo gasto — Plan acordado

Explorador interactivo del gasto público en España y su comparación con Europa.
Destino: `danielalmazan.com/a-todo-gasto/` (no publicar ni crear repositorio remoto sin autorización explícita).

Este documento recoge las decisiones cerradas en la sesión de planificación del 2026-11-28 (Q1–Q37).
Metodología detallada: [METODOLOGIA.md](METODOLOGIA.md). Auditoría de datos: [DATA_AUDIT.md](DATA_AUDIT.md).
Guías de diseño comunes: [SITE_DESIGN_GUIDELINES.md](SITE_DESIGN_GUIDELINES.md).

---

## 1. Alcance

### Preguntas que responde (cuatro)

1. ¿Cuánto gastamos? — apertura
2. ¿En qué gastamos? — sección A
3. ¿Cómo hemos cambiado? — sección B
4. ¿Cómo nos comparamos con Europa? — secciones C y D

"¿Quién gasta?" queda fuera como sección (Q16-b): el sitio muestra **solo el gasto consolidado del total de las Administraciones Públicas (S13)**. La metodología explica la consolidación y por qué los subsectores no se suman (≈ 248.000 M€ de transferencias entre administraciones en 2024).

### v1 esencial (Q2)

| Sección | Contenido |
|---|---|
| Apertura | Contador animado, % PIB, gasto real por habitante, variación real vs año anterior y vs 2019, dato de escala (€/segundo o €/habitante/día), transición hacia la sección A |
| A · ¿En qué gastamos? | Sankey expandible (escritorio) / barra de 100 € con filas desplegables (móvil), ficha de categoría, selector de año con reproducción, selector de métrica, vista "cada 100 €" |
| B · ¿Cómo hemos cambiado? | B1 áreas apiladas · B2 trayectorias e índice 100 · B4 descomposición entre dos años con presets · B5 marcas de contexto activables |
| C · España frente a Europa | C1 ranking animado · C2 comparación histórica · C3 barras alineadas España vs país/UE27 · C4 heatmap |
| D · El contexto importa | D1 dispersión contextual animada + advertencias institucionales (D3) integradas |
| Metodología | Página/sección accesible, enlaces a fuentes, CSV descargables |

### Extensiones (v1.1+, no eliminadas)

- B3 carrera de barras.
- Treemap alternativo en A.
- C3 con Sankeys lado a lado.
- D2 ratios indicativos de gasto (por residente 65+, por niño, por parado…).
- Datos por comunidad autónoma (IGAE tiene divisiones × CCAA 2012–2024; Q9).
- Seleccionar una legislatura como periodo de comparación en B4.

---

## 2. Datos (resumen; detalle en METODOLOGIA.md)

| Decisión | Acuerdo |
|---|---|
| Fuente España (Q17) | IGAE (xlsx COFOG, S13) para apertura, A y B. Eurostat `gov_10a_exp` para C y D, España incluida, en una misma versión. Diferencias IGAE↔Eurostat calculadas y documentadas |
| Último año (Q18) | España 1995–2025P (IGAE publica 2025P el 30-11-2026). Europa: 2024 como año común. Lo provisional se marca visualmente |
| Precios constantes (Q19) | Euros de 2025, deflactor del PIB nacional rebasado a 2025 = 100 |
| % PIB (Q20) | Recalculado por nosotros con la versión más reciente de `nama_10_gdp` (moneda nacional); el `PC_GDP` publicado solo como control |
| Países (Q21) | UE27 + agregado oficial EU27_2020 (desde 2010) + NO, CH, IS. Reino Unido excluido (no está en Eurostat), con nota. Sin agregados propios |
| Antes de 1995 (Q22) | No. Serie desde 1995, sin empalmes |
| Población (Q23) | Población media anual de cuentas nacionales (`nama_10_pe`); 1 de enero solo para estructura por edad |
| PPS (Q24) | Gasto en moneda nacional / PPP del PIB (`prc_ppp_ind_1`, UE27 = 1) / población, con advertencia |
| Huecos (Q25) | "Sin dato" explícito en rankings y heatmap; nunca estimado ni cero |
| Contexto (Q26) | Población 65+, 80+, 0–17; tasa de dependencia; fecundidad; paro; % privado del gasto sanitario; deuda % PIB; propiedad de vivienda; sobrecarga por coste de vivienda; densidad; PIB por habitante en PPS. OTAN solo como nota en Defensa |

### Métricas por sección (Q4)

| Sección | Métricas | Por defecto |
|---|---|---|
| Apertura / A | real, % PIB, real por habitante, cada 100 € | real + % del total |
| B | real, % PIB, real por habitante, nominal, % del total, índice 100 | real |
| C | % PIB, PPS por habitante, % del total, crecimiento real indexado | % PIB |
| D | % PIB, PPS por habitante | % PIB |

Las siete métricas (real, % PIB, real por habitante, nominal, nominal por habitante, % del total, PPS por habitante) aparecen siempre en la ficha de categoría y en los CSV. Al cambiar de sección se conserva la métrica si existe allí; si no, se usa la de por defecto de esa sección.

---

## 3. Experiencia

- **Formato (Q3):** explorador por secciones con divulgación progresiva. Cada sección abre con una frase-hallazgo generada de los datos; los controles avanzados quedan plegados.
- **Idioma (Q1-c, Q11):** ES por defecto, sea cual sea el idioma del dispositivo (cambio del 30-11-2026; antes se detectaba). URLs `/` (ES) y `/en/` (EN), con el selector ES/EN en la cabecera. Al cambiar de idioma se conservan selecciones y vista. El nombre "A todo gasto" no se traduce; el lema sí (p. ej. "Where Spain's public money goes").
- **Modo claro/oscuro (Q7):** sigue al sistema, con interruptor (patrón Por decreto: `data-theme` en `<html>`, script inline antes del pintado). Cada categoría lleva color **y** icono o patrón.
- **Sankey en móvil (Q5):** <600 px → barra de 100 € dividida en filas horizontales que se despliegan en grupos; ≥600 px → Sankey horizontal. El mismo modelo de datos y la misma animación de expansión.
- **Partículas (Q6):** sutiles, en Canvas sobre el SVG, con densidad proporcional al flujo; solo en la animación inicial y en el flujo seleccionado. Desactivadas con `prefers-reduced-motion` o con la pestaña oculta.
- **Grupos en el Sankey (Q36):** al expandir se muestran todos los grupos de la división; los menores del 2% se agrupan en "Otros de X" (desglosados en ficha y tabla). GF0108 se oculta (vale 0 en el consolidado).
- **Contexto político (Q8):** bandas por presidente del Gobierno, desactivadas por defecto. Los años de transición (1996, 2004, 2011/12, 2018) van rayados como mixtos. Etiquetas descriptivas y nota fija: "el gasto incluye CCAA, CCLL y Seguridad Social, no solo el Gobierno central". Eventos: crisis financiera 2008, crisis de deuda 2010–2013, COVID 2020–21 y posiblemente reformas o el plan de recuperación (MRR).
- **Orden (Q27):** Apertura → A → B → C → D → Metodología. Indicadores de contexto también en las fichas y en C.
- **Textos de las categorías (Q29):** redactados a partir del manual COFOG (ONU/Eurostat), revisados por Daniel, en ES y EN. Nombres oficiales y, si hace falta, nombre corto junto al oficial. Notas fijas: Defensa ≠ gasto OTAN (pensiones militares en GF10, sanidad militar en GF07); Intereses (GF0107) es pago de intereses, no amortización.
- **Insights (Q30):** generados en el navegador con un catálogo cerrado de plantillas ES/EN y umbrales mínimos de relevancia. Siempre se distingue % de p.p.; sin verbos causales ni valorativos. "País más parecido" = menor distancia entre los porcentajes de las 10 divisiones sobre el total.
- **Contribuciones en B4 (Q31):** en términos reales por defecto; contribución = Δ categoría / Δ total, que puede ser negativa o >100%. Si |Δ total| < 1% se ocultan los porcentajes y se muestran solo cambios absolutos, con nota. ~~Waterfall en escritorio~~ → barras divergentes ordenadas en todos los tamaños (cambio de la fase 5: un waterfall en euros necesita un eje truncado porque los cambios son pequeños frente al total; las barras con fila «Total» muestran lo mismo sin truncar). Presets 1995, 2000, 2007, 2010, 2014, 2019, 2020 → último año, según los años disponibles.
- **Países (Q32):** banderas SVG circulares (librería MIT, solo las ~30 necesarias) + código ISO. UE27 como referencia con estilo distinto (línea discontinua, sin bandera).

---

## 4. Integración danielalmazan.com (Q12–Q15)

Plantilla: `../decreto_ley` (Por decreto).

- **Stack:** Vite 8 + React 19 + TypeScript, Node 24. Módulos de d3 (`d3-scale`, `d3-shape`, `d3-hierarchy`, `d3-sankey`, `d3-transition`); Canvas solo para las partículas. Fuentes autoalojadas (`@fontsource`).
- **Rutas:** `base: "/a-todo-gasto/"`; segunda entrada `en/index.html`.
- **Pipeline:** Python. `data/raw` (fuera de git) → `data/interim` → `data/clean` → `data/derived` → `public/data` (JSON + CSV).
- **Despliegue (futuro, solo con autorización):** repositorio propio + GitHub Pages vía Actions detrás de Cloudflare. Sin cron semanal: actualización manual (`npm run data`) con un aviso opcional de datos nuevos.
- **Barra superior:** marca (título + icono a su derecha) a la izquierda; ES/EN y tema a la derecha. Barra compacta fija al hacer scroll (IntersectionObserver sobre el hero).
- **Ko-fi + miga del logo DA:** script compartido `https://danielalmazan.com/assets/site-footer/v1/site-footer.js` con `data-project-es/en="A todo gasto"`, `data-home-anchor` en la barra superior y un ancla extra en la barra compacta.
- **Analítica:** snippet canónico de Cloudflare Web Analytics (`../Web/assets/cloudflare-web-analytics.html`), al final de `<body>`.
- **Metadatos para compartir:** OG/Twitter con URLs absolutas, `social.png` / `social-en.png` 1200×630 generados con `npm run social` desde `tools/share.html`, imagen para la tarjeta del catálogo, canonical + hreflang (x-default = ES), favicon SVG = icono del proyecto.
- **Compartir/descargar en cada gráfico:** menú con
  1. compartir imagen (PNG con marca: franja de acento, título, opciones activas, leyenda, fuente, URL; Web Share API, si no hay, descarga);
  2. descargar PNG/SVG;
  3. CSV de los datos visibles (con escape anti-fórmulas);
  4. copiar enlace con el estado del gráfico (deep link).
- **Footer:** según las guías. Escritorio: enlace a danielalmazan.com en negrita y subrayado a la izquierda, crédito + metodología/fuentes en el centro, marca a la derecha. Móvil: sin la marca repetida.
- **Catálogo:** al publicar, añadir el proyecto a `../Web/data/project_catalog.yml` y `publication_sources.json`.

---

## 5. Diseño (Q10, Q34)

Dirección: **ríos de dinero + toque "a todo gas"**. El icono es una "€" que se abre en cintas de colores, con un trazo de velocidad. Título en tipografía condensada pesada; cuerpo en una grotesca muy legible. El Sankey hace de identidad visual.

**Elegido (2026-11-28):**
- **Icono:** "€ en cintas": el arco del euro en tinta y sus dos barras abriéndose en cintas de colores COFOG hacia la derecha. Es también el favicon.
- **Tipografía (pareja B):** Bricolage Grotesque 800 condensada (`wdth` 75) para títulos y cifras; Hanken Grotesk para el texto.
- **Paleta COFOG:** la de `design/bocetos.html`, con variantes para modo claro y oscuro.

| División | Claro | Oscuro |
|---|---|---|
| 01 Servicios públicos generales | `#66707F` | `#A3ACBA` |
| 02 Defensa | `#6E7A2A` | `#A9B653` |
| 03 Orden público y seguridad | `#0E6F7A` | `#26A3AE` |
| 04 Asuntos económicos | `#CF6410` | `#FF9A45` |
| 05 Protección del medio ambiente | `#2B9A5E` | `#4FCB86` |
| 06 Vivienda y servicios comunitarios | `#A8741C` | `#D8A447` |
| 07 Salud | `#D9363E` | `#FF6B6F` |
| 08 Ocio, cultura y religión | `#D35AB0` | `#F7A2DC` |
| 09 Educación | `#2563D6` | `#4F8BFF` |
| 10 Protección social | `#5B2D93` | `#CDB4FF` |

- **Base:** fondo claro `#F6F7FB`, tinta `#171C3A`; fondo oscuro `#0F1630`, tinta `#EEF0F8`. No hay color de acento: los controles usan la tinta.
- **Apertura:** la cifra total cortada en diez franjas proporcionales que continúan en el Sankey.

Referencia original (fase 2): **página de bocetos estática** con 2–3 variantes del logo, 2–3 parejas tipográficas (evitar Barlow Condensed y Archivo, ya usadas), paleta COFOG validada en claro y oscuro, y maquetas de la apertura y del Sankey en móvil y escritorio. Daniel elige.

---

## 6. Calidad (Q33)

- Tabla de datos alternativa accesible en cada gráfico; navegación por teclado; foco visible distinto de la selección.
- Python `unittest`: sumas COFOG, rebase del deflactor, % PIB, per cápita, PPS, unidades, huecos, IGAE↔Eurostat, contribuciones.
- Vitest para la lógica del frontend (métricas, insights, estado en URL).
- Playwright + `@axe-core/playwright` en `chromium-desktop` y `chromium-phone`.

---

## 7. Fases (Q37)

| Fase | Trabajo | Depende de |
|---|---|---|
| 0 | `git init` local; PLAN, METODOLOGIA, DATA_AUDIT, AGENTS | — |
| 1 | Pipeline de datos Python (IGAE incl. 2025P, Eurostat, métricas, validaciones, export a `public/data`, informe IGAE↔Eurostat) | 0 |
| 2 | Página de bocetos de diseño → elección | 0 (en paralelo con 1) |
| 3 | Esqueleto del frontend: rutas ES/EN, tema, barras, footer, site-footer.js, analítica, estado en URL | 1, 2 |
| 4 | Apertura + sección A | 3 |
| 5 | Sección B (B1, B2, B4, B5) | 3 |
| 6 | Sección C (C1, C2, C3 barras, C4) | 3 |
| 7 | Sección D (D1 + advertencias) | 6 |
| 8 | Insights, menú compartir/descargar, miniaturas sociales, metodología, QA completo | 4–7 |

## 8. Restricciones

- No crear repositorio en GitHub, no desplegar, no publicar nada externamente, no modificar otros proyectos sin autorización explícita.
- No inventar ni interpolar datos. Cada cifra mostrada debe poder trazarse a una fuente oficial descargada.
- Neutralidad política: descripciones, no juicios; correlaciones, no causas; más gasto ≠ mejores servicios.

## 9. Estado (2026-11-30)

Publicado el 30-11-2026 en https://danielalmazan.com/a-todo-gasto/ (ES) y `/en/`, desde el repositorio público `danialmazan/a-todo-gasto` (GitHub Pages vía Actions, `.github/workflows/pages.yml`: tests, build y deploy en cada push a `main`). Datos: IGAE 1995–2025P (publicación del 30-11-2026) y Eurostat. En el catálogo de danielalmazan.com: tarjeta en «Otros» (Población y economía) y proyecto destacado principal (ver `../Web/deployment/README.md`).

Actualizar datos: `npm run data:refresh`, revisar `reports/validation.md`, `npm test`, commit y push (el push publica). Al actualizar, la fecha de la tarjeta del catálogo se mueve con `audit_publication_dates.py` en `../Web`.

Pendiente de revisión por Daniel: definiciones de las funciones (`src/lib/cofog.ts`) y advertencias (`src/lib/caveats.ts`). Extensiones sin hacer: B3, treemap, Sankeys lado a lado, D2, CCAA, legislatura como periodo.
