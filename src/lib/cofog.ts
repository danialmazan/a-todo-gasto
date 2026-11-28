import type { Lang } from "../i18n";

/** Metadatos editoriales de las diez divisiones COFOG. Las definiciones resumen el manual COFOG
 *  (Naciones Unidas / Eurostat, «Manual on sources and methods for the compilation of COFOG statistics»).
 *  El nombre oficial viene siempre de los datos (IGAE / Eurostat); aquí solo hay nombres cortos. */
export interface DivisionInfo { short: Record<Lang, string>; def: Record<Lang, string>; note?: Record<Lang, string> }

export const DIVISIONS = ["GF01", "GF02", "GF03", "GF04", "GF05", "GF06", "GF07", "GF08", "GF09", "GF10"] as const;
export type DivisionCode = (typeof DIVISIONS)[number];

export const divisionOf = (code: string) => (code.length >= 4 && code !== "TOTAL" ? code.slice(0, 4) : null) as DivisionCode | null;
export const colorVar = (code: string) => { const d = divisionOf(code); return d ? `var(--c${d.slice(2)})` : "var(--ink)"; };

export const INFO: Record<DivisionCode, DivisionInfo> = {
  GF01: {
    short: { es: "Servicios generales", en: "General services" },
    def: {
      es: "Funcionamiento de los órganos ejecutivos y legislativos, gestión financiera y tributaria, asuntos exteriores, ayuda al desarrollo, servicios generales de personal y estadística, investigación básica y los intereses de la deuda pública.",
      en: "Executive and legislative bodies, financial and fiscal management, foreign affairs, development aid, general personnel and statistical services, basic research and interest on public debt.",
    },
    note: {
      es: "Las transferencias entre administraciones (grupo 01.8) no aparecen: en el gasto consolidado se anulan entre sí.",
      en: "Transfers between levels of government (group 01.8) do not appear: they cancel out in consolidated spending.",
    },
  },
  GF02: {
    short: { es: "Defensa", en: "Defence" },
    def: {
      es: "Defensa militar y civil, ayuda militar al exterior e I+D relacionada con la defensa.",
      en: "Military and civil defence, foreign military aid and defence-related R&D.",
    },
    note: {
      es: "No coincide con el gasto en defensa según la OTAN, que sigue otra definición e incluye partidas que COFOG clasifica en otras funciones.",
      en: "This is not NATO defence spending, which follows a different definition and includes items COFOG classifies under other functions.",
    },
  },
  GF03: {
    short: { es: "Orden público", en: "Public order" },
    def: {
      es: "Policía, protección contra incendios, tribunales de justicia y prisiones.",
      en: "Police, fire protection, law courts and prisons.",
    },
  },
  GF04: {
    short: { es: "Asuntos económicos", en: "Economic affairs" },
    def: {
      es: "Políticas económicas y laborales generales, agricultura y pesca, energía, industria y construcción, transporte, comunicaciones y otros sectores, incluidas subvenciones y ayudas a empresas.",
      en: "General economic and labour policy, agriculture and fishing, energy, industry and construction, transport, communications and other sectors, including subsidies and aid to businesses.",
    },
  },
  GF05: {
    short: { es: "Medio ambiente", en: "Environment" },
    def: {
      es: "Gestión de residuos y de aguas residuales, reducción de la contaminación y protección de la biodiversidad y el paisaje.",
      en: "Waste and wastewater management, pollution abatement and protection of biodiversity and landscape.",
    },
  },
  GF06: {
    short: { es: "Vivienda y comunidad", en: "Housing and community" },
    def: {
      es: "Urbanismo y promoción de vivienda, desarrollo comunitario, abastecimiento de agua y alumbrado público.",
      en: "Housing and urban development, community development, water supply and street lighting.",
    },
    note: {
      es: "Las ayudas a los hogares para pagar la vivienda se clasifican en Protección social (10.6).",
      en: "Housing benefits paid to households are classified under Social protection (10.6).",
    },
  },
  GF07: {
    short: { es: "Sanidad", en: "Health" },
    def: {
      es: "Medicamentos y productos sanitarios, atención primaria y ambulatoria, hospitales y salud pública. Solo gasto público: el que pagan los hogares o los seguros privados no se incluye.",
      en: "Medicines and medical products, outpatient care, hospitals and public health. Public spending only: what households or private insurers pay is not included.",
    },
  },
  GF08: {
    short: { es: "Ocio, cultura y religión", en: "Recreation, culture, religion" },
    def: {
      es: "Instalaciones y servicios deportivos y recreativos, cultura, radio, televisión y edición públicas, y servicios religiosos y comunitarios.",
      en: "Sports and recreational facilities and services, culture, public broadcasting and publishing, and religious and community services.",
    },
  },
  GF09: {
    short: { es: "Educación", en: "Education" },
    def: {
      es: "Todos los niveles educativos, desde infantil hasta la universidad, y servicios auxiliares como el transporte escolar o los comedores.",
      en: "All levels of education, from pre-primary to university, and ancillary services such as school transport and meals.",
    },
  },
  GF10: {
    short: { es: "Protección social", en: "Social protection" },
    def: {
      es: "Pensiones de jubilación, incapacidad y supervivencia (viudedad y orfandad), prestaciones por desempleo, ayudas a la familia y los hijos, a la vivienda y contra la exclusión social, en dinero o en servicios.",
      en: "Old-age, disability and survivors' pensions, unemployment benefits, family and child support, housing benefits and support against social exclusion, in cash or in kind.",
    },
  },
};

export const shortName = (code: string, lang: Lang, official: string) =>
  (code.length === 4 && code in INFO ? INFO[code as DivisionCode].short[lang] : official);

/** Iconos 20×20 de trazo (uno por división), para no depender solo del color. */
export const ICON_PATHS: Record<DivisionCode, string> = {
  GF01: "M3 17h14M4 8h12M10 3 3 7h14zM5.5 8v8M10 8v8M14.5 8v8",
  GF02: "M10 2.5 16 5v5c0 3.6-2.6 6.4-6 7.5C6.6 16.4 4 13.6 4 10V5z",
  GF03: "M10 2.5l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L2.8 7.7l5-.6z",
  GF04: "M3 16 8 4M17 16 12 4M10 6v2M10 11v2",
  GF05: "M5 15c0-6 4-10 11-10 0 7-4 11-10 11M5 15l5-5",
  GF06: "M3 9.5 10 4l7 5.5M5 8v8h10V8M8.5 16v-4h3v4",
  GF07: "M8 3h4v5h5v4h-5v5H8v-5H3V8h5z",
  GF08: "M7 15.5a2 2 0 1 1-2-2 2 2 0 0 1 2 2zm0 0V5l9-2v10.5M16 13.5a2 2 0 1 1-2-2 2 2 0 0 1 2 2z",
  GF09: "M2 7.5 10 4l8 3.5-8 3.5zM5.5 9v4c2.5 2 6.5 2 9 0V9",
  GF10: "M3 11.5c2 0 3.5 1.5 5 1.5h3a1 1 0 0 0 0-2H9M3 16l2-1c1 0 4 1.5 6 1.5s4-2 6-4.5l-1-1-4 2.5M14.2 5.5a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0z",
};
