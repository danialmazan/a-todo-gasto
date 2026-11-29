import type { Lang } from "../i18n";

/** Advertencias institucionales por función (sección D3). Descriptivas, sin juicios sobre niveles «adecuados».
 *  Clave: código COFOG exacto o división; se usa la más específica disponible. */
const PENSIONS: Record<Lang, string> = {
    es: "Donde las pensiones privadas obligatorias o de empresa pesan mucho (como en Países Bajos, Dinamarca o Suiza), una parte de los ingresos en la vejez no pasa por el gasto público. Además, unos países gravan las pensiones y otros apenas: el gasto bruto no equivale a lo que reciben los pensionistas.",
    en: "Where mandatory private or occupational pensions are large (as in the Netherlands, Denmark or Switzerland), part of old-age income does not go through public spending. Some countries also tax pensions while others barely do: gross spending is not what pensioners receive.",
};

export const CAVEATS: Record<string, Record<Lang, string>> = {
  GF1002: PENSIONS,
  GF1003: PENSIONS,
  GF10: {
    es: "La protección social reúne pensiones, desempleo, familia, vivienda y exclusión social. Su peso depende mucho de la edad de la población, del ciclo económico y de cuánto se cubre con sistemas privados obligatorios.",
    en: "Social protection combines pensions, unemployment, family, housing and social exclusion. Its weight depends heavily on population age, the economic cycle and how much is covered by mandatory private schemes.",
  },
  GF1006: {
    es: "Son ayudas a los hogares para pagar la vivienda. La política de vivienda también actúa con beneficios fiscales, vivienda pública gestionada por empresas fuera de las Administraciones Públicas o regulación, que no aparecen aquí.",
    en: "These are benefits to help households pay for housing. Housing policy also works through tax breaks, public housing run by companies outside general government, or regulation, none of which appear here.",
  },
  GF07: {
    es: "Los sistemas sanitarios se financian de formas distintas: con impuestos (como España), con cotizaciones a seguros públicos (como Alemania o Francia) o con seguros obligatorios gestionados por aseguradoras privadas (como Suiza), que no cuentan como gasto público. El gasto que pagan directamente los hogares tampoco aparece aquí.",
    en: "Health systems are financed differently: through taxes (as in Spain), contributions to public insurance (as in Germany or France) or mandatory insurance run by private insurers (as in Switzerland), which does not count as public spending. What households pay directly is not shown either.",
  },
  GF09: {
    es: "Influyen la duración de la escolaridad obligatoria, el número de estudiantes y el peso de la enseñanza privada. El gasto que pagan las familias (matrículas, academias) no se incluye.",
    en: "The length of compulsory schooling, the number of students and the weight of private education all matter. What families pay (fees, private tuition) is not included.",
  },
  GF1005: {
    es: "Depende sobre todo del ciclo económico: sube de forma automática cuando aumenta el paro. También influyen la cuantía y duración de las prestaciones. Las políticas activas de empleo suelen clasificarse en Asuntos económicos.",
    en: "It depends mostly on the economic cycle: it rises automatically when unemployment goes up. The level and duration of benefits also matter. Active labour market policies are usually classified under Economic affairs.",
  },
  GF1004: {
    es: "Parte del apoyo a las familias se da con deducciones y desgravaciones fiscales, que reducen ingresos en lugar de aumentar el gasto y no aparecen aquí.",
    en: "Part of family support is given through tax credits and allowances, which reduce revenue rather than add to spending and are not shown here.",
  },
  GF0107: {
    es: "Son los intereses de la deuda pública: dependen del volumen de deuda y de los tipos a los que se emitió en años anteriores. No reflejan gasto en servicios.",
    en: "This is interest on public debt: it depends on the stock of debt and the rates at which it was issued in previous years. It does not reflect spending on services.",
  },
  GF02: {
    es: "No equivale al gasto en defensa según la OTAN, que usa otra definición. La pertenencia a la OTAN y los compromisos internacionales difieren entre países.",
    en: "This is not NATO defence spending, which uses another definition. NATO membership and international commitments differ between countries.",
  },
  GF04: {
    es: "Las infraestructuras y servicios gestionados por empresas públicas que no forman parte de las Administraciones Públicas no aparecen como gasto. El tamaño del territorio y la densidad de población también influyen.",
    en: "Infrastructure and services run by public corporations outside general government do not appear as spending. Land area and population density also matter.",
  },
  GF06: {
    es: "Las ayudas a la vivienda pagadas a los hogares se clasifican en Protección social (10.6); aquí solo está el urbanismo, el agua y el alumbrado.",
    en: "Housing benefits paid to households are classified under Social protection (10.6); this function covers urban development, water and street lighting.",
  },
};

export const GENERAL_CAVEAT: Record<Lang, string> = {
  es: "Al comparar países conviene tener en cuenta: los precios (los PPS solo corrigen los de toda la economía), los beneficios fiscales que no son gasto, si las prestaciones tributan o no, la provisión pública frente a la privada y el momento del ciclo económico. Una relación entre dos variables no indica causa ni un nivel «correcto» de gasto, y gastar más no equivale a mejores servicios.",
  en: "When comparing countries, bear in mind: prices (PPS only adjust for economy-wide prices), tax breaks that are not spending, whether benefits are taxed, public versus private provision and the point in the economic cycle. A relationship between two variables does not indicate cause or a “correct” level of spending, and spending more is not the same as better services.",
};

export function caveatFor(code: string): Record<Lang, string> | null {
  return CAVEATS[code] ?? CAVEATS[code.slice(0, 4)] ?? null;
}
