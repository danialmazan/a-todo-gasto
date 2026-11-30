import { useEffect, useState } from "react";
import type { CoreData } from "../data";
import { fmtDate, useLang, useT } from "../i18n";

const base = import.meta.env.BASE_URL;

/** Metodología y datos: versión divulgativa de docs/METODOLOGIA.md. */
export function MethodSection({ data }: { data: CoreData }) {
  const t = useT(), lang = useLang();
  const m = data.meta;
  const es = lang === "es";
  const y0 = m.spain.years[0], y1 = m.spain.years[1];
  const prov = m.spain.provisional.join(", ");
  const eu = m.vintage.eurostat_updated.gov_10a_exp;
  const [open, setOpen] = useState(() => location.hash === "#metodologia");
  useEffect(() => {
    const f = () => { if (location.hash === "#metodologia") setOpen(true); };
    addEventListener("hashchange", f);
    // Los enlaces a #metodologia (pie, barra) la abren aunque el hash no cambie.
    const click = (e: MouseEvent) => { const a = (e.target as HTMLElement).closest?.('a[href="#metodologia"]'); if (a) setOpen(true); };
    document.addEventListener("click", click);
    return () => { removeEventListener("hashchange", f); document.removeEventListener("click", click); };
  }, []);
  const sources: { label: string; url?: string }[] = [
    { label: es ? "IGAE · Gasto de las Administraciones Públicas por funciones (COFOG)" : "IGAE · General government spending by function (COFOG)", url: m.sources.igae_cofog?.page },
    { label: "Eurostat · gov_10a_exp (COFOG)", url: "https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table" },
    { label: es ? "Eurostat · nama_10_gdp (PIB y deflactor)" : "Eurostat · nama_10_gdp (GDP and deflator)", url: "https://ec.europa.eu/eurostat/databrowser/view/nama_10_gdp/default/table" },
    { label: es ? "Eurostat · nama_10_pe (población media)" : "Eurostat · nama_10_pe (average population)", url: "https://ec.europa.eu/eurostat/databrowser/view/nama_10_pe/default/table" },
    { label: es ? "Eurostat · prc_ppp_ind_1 (paridades de poder de compra)" : "Eurostat · prc_ppp_ind_1 (purchasing power parities)", url: "https://ec.europa.eu/eurostat/databrowser/view/prc_ppp_ind_1/default/table" },
    { label: es ? "Eurostat · indicadores de contexto (demo_pjanind, demo_find, une_rt_a, hlth_sha11_hf, gov_10dd_edpt1, ilc_lvho02, ilc_lvho07a, demo_r_d3dens, nama_10_pc)" : "Eurostat · context indicators (demo_pjanind, demo_find, une_rt_a, hlth_sha11_hf, gov_10dd_edpt1, ilc_lvho02, ilc_lvho07a, demo_r_d3dens, nama_10_pc)" },
  ];

  return (
    <section id="metodologia" className="chapter method" aria-labelledby="metodologia-h">
      <div className="method-head">
        <h2 id="metodologia-h" className="display">{t.sec.metodologia.titulo}</h2>
        <button type="button" className="toggle" aria-expanded={open} aria-controls="metodologia-body"
          aria-label={open ? t.ficha.ocultar : t.ficha.mostrar} title={open ? t.ficha.ocultar : t.ficha.mostrar} onClick={() => setOpen((o) => !o)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">{open
            ? <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            : <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>
        </button>
      </div>
      <div className="prose" id="metodologia-body" hidden={!open}>
        {es ? <>
          <h3>Qué se mide</h3>
          <p>El <b>gasto total de las Administraciones Públicas</b> según la contabilidad nacional europea (SEC 2010): Estado, comunidades autónomas, entidades locales y fondos de la Seguridad Social, <b>consolidado</b>, es decir, sin contar dos veces el dinero que se transfieren entre sí. No es el presupuesto ni su ejecución, ni la contratación pública. Los ingresos, el déficit y la deuda quedan fuera; los intereses de la deuda sí son gasto.</p>
          <p>El gasto se clasifica por funciones según <b>COFOG</b>, la clasificación internacional de las funciones de las administraciones: 10 divisiones y 69 grupos. Las transferencias entre administraciones (grupo 01.8) valen cero en el total consolidado y no se muestran. Por eso tampoco se suman los subsectores: en 2024 su suma superaría al total en unos 250.000 millones.</p>
          <h3>Fuentes y cobertura</h3>
          <p>España: IGAE, de {y0} a {y1}{prov ? ` (${prov}, provisional)` : ""}. Europa: Eurostat, con el último año común para todos los países ({m.europe.reference_year}). Desde 1999, IGAE y Eurostat coinciden para España; antes, se usan euros con el tipo fijo de la peseta (166,386) para ambas. No hay series anteriores a 1995 comparables. Algunos países publican los grupos COFOG desde 2000 o 2001 y otros con huecos; el agregado UE27 empieza en 2010. Reino Unido no aparece porque Eurostat no publica sus datos.</p>
          <h3>Cómo se calcula</h3>
          <ul>
            <li><b>Euros constantes de {m.base_year}</b>: gasto nominal ajustado con el deflactor del PIB de cada país, reescalado para que {m.base_year} = 100. Así se descuenta la inflación general, no la de los servicios públicos.</li>
            <li><b>% del PIB</b>: recalculado con la versión más reciente del PIB de Eurostat; puede diferir unas décimas (en algunos países y años, más de un punto) del porcentaje que Eurostat publicó con un PIB anterior.</li>
            <li><b>Por habitante</b>: dividido entre la población media del año (cuentas nacionales).</li>
            <li><b>PPS por habitante</b>: gasto en moneda nacional dividido entre la paridad de poder de compra del PIB (UE27 = 1) y la población. Corrige los precios de toda la economía, no los de los servicios públicos.</li>
            <li><b>Comparaciones entre países</b>: cada país usa su propio deflactor; los euros constantes no se comparan entre países (para eso están el % del PIB y los PPS). La UE27 es siempre el agregado oficial, no una media de países.</li>
            <li><b>Qué explica el cambio</b>: la aportación de cada función es su variación dividida entre el valor inicial del total (en puntos); su parte del cambio puede superar el 100 % o ser negativa. Si el total cambia menos de un 1 %, solo se muestran cambios absolutos.</li>
          </ul>
          <h3>Datos ausentes, provisionales y revisiones</h3>
          <p>Un dato ausente nunca se trata como cero ni se estima: se indica «sin dato». Las cifras provisionales se marcan y pueden revisarse en próximas publicaciones; esta web se actualiza cuando lo hacen las fuentes.</p>
          <h3>Gobiernos, contexto e interpretación</h3>
          <p>Las bandas de presidentes usan las fechas de nombramiento publicadas en el BOE. Con datos anuales, los años de cambio no se asignan a ningún Gobierno. El gasto incluye todas las administraciones, así que los cambios no se atribuyen solo al Gobierno central. Las frases automáticas describen los datos y no establecen causas. Las líneas de tendencia son descriptivas (mínimos cuadrados sin ponderar) y no señalan un nivel «correcto» de gasto. Gastar más o menos no equivale a mejores o peores servicios.</p>
        </> : <>
          <h3>What is measured</h3>
          <p><b>Total general government spending</b> under the European national accounts (ESA 2010): central government, regions, local government and social security funds, <b>consolidated</b>, so money they transfer to each other is not counted twice. It is not the budget or its execution, nor public procurement. Revenue, deficit and debt are out of scope; interest on debt is spending.</p>
          <p>Spending is classified by function using <b>COFOG</b>, the international classification of the functions of government: 10 divisions and 69 groups. Transfers between levels of government (group 01.8) are zero in the consolidated total and are not shown. That is also why subsectors are not added up: in 2024 their sum would exceed the total by about €250 billion.</p>
          <h3>Sources and coverage</h3>
          <p>Spain: IGAE, {y0} to {y1}{prov ? ` (${prov}, provisional)` : ""}. Europe: Eurostat, using the latest year common to all countries ({m.europe.reference_year}). From 1999 IGAE and Eurostat match for Spain; earlier years use the fixed peseta rate (166.386) in both. There are no comparable series before 1995. Some countries publish COFOG groups only from 2000 or 2001, others with gaps; the EU27 aggregate starts in 2010. The United Kingdom is not shown because Eurostat does not publish its data.</p>
          <h3>How it is calculated</h3>
          <ul>
            <li><b>{m.base_year} constant euros</b>: nominal spending adjusted with each country's GDP deflator, rescaled so that {m.base_year} = 100. This removes general inflation, not the inflation of public services.</li>
            <li><b>% of GDP</b>: recalculated with Eurostat's latest GDP vintage; it can differ by a few tenths (more than a point for some country-years) from the percentage Eurostat published with an earlier GDP.</li>
            <li><b>Per person</b>: divided by the year's average population (national accounts).</li>
            <li><b>PPS per person</b>: spending in national currency divided by the GDP purchasing power parity (EU27 = 1) and population. It adjusts for economy-wide prices, not those of public services.</li>
            <li><b>Cross-country comparisons</b>: each country uses its own deflator; constant euros are not compared across countries (% of GDP and PPS are used for that). The EU27 is always the official aggregate, not an average of countries.</li>
            <li><b>What explains the change</b>: each function's contribution is its change divided by the initial total (in points); its share of the change can exceed 100% or be negative. If the total changes by less than 1%, only absolute changes are shown.</li>
          </ul>
          <h3>Missing data, provisional figures and revisions</h3>
          <p>Missing data is never treated as zero or estimated: it is shown as “no data”. Provisional figures are flagged and may be revised in future releases; this site is updated when the sources are.</p>
          <h3>Governments, context and interpretation</h3>
          <p>Prime-minister bands use appointment dates published in the BOE. With annual data, years with a change are not assigned to either government. Spending covers all levels of government, so changes are not attributed to central government alone. Automatic sentences describe the data and do not establish causes. Trend lines are descriptive (unweighted least squares) and do not indicate a “correct” level of spending. Spending more or less is not the same as better or worse services.</p>
        </>}

        <h3>{es ? "Descargas" : "Downloads"}</h3>
        <ul className="downloads">
          <li><a href={`${base}data/csv/espana_gasto_cofog.csv`} download>{es ? "España: gasto por funciones y grupos, siete medidas (CSV)" : "Spain: spending by function and group, seven measures (CSV)"}</a></li>
          <li><a href={`${base}data/csv/europa_gasto_cofog.csv`} download>{es ? "Europa: gasto por país, función y grupo, siete medidas (CSV)" : "Europe: spending by country, function and group, seven measures (CSV)"}</a></li>
        </ul>
        <h3>{es ? "Fuentes oficiales" : "Official sources"}</h3>
        <ul className="sources">
          {sources.map((s) => <li key={s.label}>{s.url ? <a href={s.url} rel="noopener">{s.label}</a> : s.label}</li>)}
        </ul>
        <p className="note">
          {es ? "Versión de los datos" : "Data vintage"}: IGAE {m.vintage.igae_updated} ({m.vintage.igae_edition}); Eurostat {eu ? fmtDate(eu, lang) : "–"}; {es ? "descargados el" : "retrieved"} {fmtDate(m.vintage.built, lang)}.{" "}
          {es ? `Validaciones automáticas: ${m.validation.checks - m.validation.failed} de ${m.validation.checks} superadas.` : `Automatic checks: ${m.validation.checks - m.validation.failed} of ${m.validation.checks} passed.`}
        </p>
      </div>
    </section>
  );
}
