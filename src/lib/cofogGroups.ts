import type { Lang } from "../i18n";

/** Definiciones breves de los grupos COFOG (resumen del manual COFOG de Naciones Unidas / Eurostat).
 *  Los grupos de I+D y «n.c.o.p.» (no clasificados en otra parte) siguen un patrón común. */
type Def = Record<Lang, string>;

const D: Record<string, Def> = {
  GF0101: { es: "Funcionamiento del Gobierno y del Parlamento, gestión de la hacienda pública y de los impuestos, y servicio exterior y diplomático.", en: "Running government and parliament, managing public finances and taxes, and the foreign and diplomatic service." },
  GF0102: { es: "Ayuda al desarrollo y cooperación económica con otros países, directamente o a través de organismos internacionales.", en: "Development aid and economic cooperation with other countries, directly or through international organisations." },
  GF0103: { es: "Servicios comunes de la administración que no corresponden a una función concreta: gestión de personal, planificación y estadística general.", en: "Common administrative services not tied to a specific function: personnel management, planning and general statistics." },
  GF0104: { es: "Investigación científica para ampliar el conocimiento, sin una aplicación práctica inmediata.", en: "Scientific research to expand knowledge, without an immediate practical application." },
  GF0106: { es: "Otros servicios públicos generales, como la organización de elecciones y referendos.", en: "Other general public services, such as running elections and referendums." },
  GF0107: { es: "Intereses de la deuda pública y gastos de su emisión y gestión. No incluye la devolución del dinero prestado.", en: "Interest on public debt and the costs of issuing and managing it. It does not include repaying the money borrowed." },
  GF0201: { es: "Fuerzas armadas de tierra, mar y aire: personal, equipamiento, instalaciones y operaciones.", en: "Land, sea and air forces: personnel, equipment, facilities and operations." },
  GF0202: { es: "Protección civil ante situaciones de conflicto: planes, simulacros y medios para proteger a la población.", en: "Civil defence: plans, exercises and resources to protect the population in case of conflict." },
  GF0203: { es: "Ayuda militar a otros países y contribuciones a misiones militares internacionales.", en: "Military aid to other countries and contributions to international military missions." },
  GF0301: { es: "Policía y fuerzas de seguridad: prevención e investigación de delitos, tráfico y control de fronteras.", en: "Police and security forces: preventing and investigating crime, traffic and border control." },
  GF0302: { es: "Bomberos: prevención y extinción de incendios y salvamento.", en: "Fire services: fire prevention, firefighting and rescue." },
  GF0303: { es: "Juzgados y tribunales, fiscalía y asistencia jurídica gratuita.", en: "Courts, public prosecution and free legal aid." },
  GF0304: { es: "Centros penitenciarios y otros servicios de cumplimiento de penas y reinserción.", en: "Prisons and other services for serving sentences and rehabilitation." },
  GF0401: { es: "Política económica y comercial general, regulación de mercados, y políticas de empleo y relaciones laborales.", en: "General economic and trade policy, market regulation, and employment and labour-relations policies." },
  GF0402: { es: "Apoyo y regulación de la agricultura, la ganadería, los bosques, la pesca y la caza.", en: "Support and regulation for farming, forestry, fishing and hunting." },
  GF0403: { es: "Políticas y ayudas relacionadas con la energía: electricidad, gas, petróleo, carbón y renovables.", en: "Energy policies and support: electricity, gas, oil, coal and renewables." },
  GF0404: { es: "Apoyo y regulación de la minería, la industria y la construcción.", en: "Support and regulation for mining, manufacturing and construction." },
  GF0405: { es: "Carreteras, ferrocarril, transporte urbano, aéreo y marítimo: infraestructuras, su mantenimiento y ayudas al transporte público.", en: "Roads, rail, urban, air and maritime transport: infrastructure, its maintenance and support for public transport." },
  GF0406: { es: "Telecomunicaciones y servicios postales.", en: "Telecommunications and postal services." },
  GF0407: { es: "Comercio, turismo, hostelería y proyectos de desarrollo que abarcan varios sectores.", en: "Retail and trade, tourism, hospitality and multi-sector development projects." },
  GF0501: { es: "Recogida, tratamiento y eliminación de residuos.", en: "Waste collection, treatment and disposal." },
  GF0502: { es: "Alcantarillado y depuración de aguas residuales.", en: "Sewerage and wastewater treatment." },
  GF0503: { es: "Protección del aire, del clima, del suelo y de las aguas, y reducción del ruido.", en: "Protecting air, climate, soil and water, and reducing noise." },
  GF0504: { es: "Protección de especies, hábitats y espacios naturales.", en: "Protecting species, habitats and natural areas." },
  GF0601: { es: "Promoción de vivienda: suelo, construcción y rehabilitación de viviendas públicas y normas de vivienda.", en: "Housing development: land, building and renovating public housing, and housing standards." },
  GF0602: { es: "Planificación urbanística y desarrollo de barrios y municipios: ordenación del territorio, renovación urbana y equipamientos.", en: "Urban planning and community development: land-use planning, urban renewal and community facilities." },
  GF0603: { es: "Captación, tratamiento y distribución de agua potable.", en: "Collecting, treating and distributing drinking water." },
  GF0604: { es: "Alumbrado de calles y espacios públicos.", en: "Lighting for streets and public spaces." },
  GF0701: { es: "Medicamentos, prótesis, gafas y otros productos sanitarios que reciben los pacientes fuera del hospital, como los de receta.", en: "Medicines, prostheses, glasses and other medical products patients receive outside hospital, such as prescriptions." },
  GF0702: { es: "Atención primaria, consultas de especialistas, dentistas y otros servicios sanitarios sin ingreso hospitalario.", en: "Primary care, specialist consultations, dentists and other health services without a hospital stay." },
  GF0703: { es: "Atención en hospitales generales y especializados.", en: "Care in general and specialised hospitals." },
  GF0704: { es: "Vacunación, vigilancia epidemiológica y prevención y promoción de la salud.", en: "Vaccination, disease surveillance, and prevention and health promotion." },
  GF0801: { es: "Instalaciones y actividades deportivas y de ocio.", en: "Sports and recreational facilities and activities." },
  GF0802: { es: "Bibliotecas, museos, teatros, patrimonio y monumentos, fiestas y apoyo a la cultura.", en: "Libraries, museums, theatres, heritage and monuments, festivals and support for culture." },
  GF0803: { es: "Radio y televisión públicas y apoyo a medios de comunicación y a la edición.", en: "Public radio and television and support for media and publishing." },
  GF0804: { es: "Apoyo a organizaciones religiosas, juveniles, cívicas y a otras asociaciones.", en: "Support for religious, youth, civic and other associations." },
  GF0901: { es: "Educación infantil y primaria.", en: "Pre-primary and primary education." },
  GF0902: { es: "Educación secundaria obligatoria, bachillerato y formación profesional de grado medio.", en: "Lower and upper secondary education, including intermediate vocational training." },
  GF0903: { es: "Formación posterior a la secundaria que no es universitaria ni de nivel superior.", en: "Education after secondary school that is neither university nor higher-level." },
  GF0904: { es: "Universidades y formación profesional de grado superior.", en: "Universities and higher vocational training." },
  GF0905: { es: "Educación de adultos y otros programas que no corresponden a un nivel concreto.", en: "Adult education and other programmes not tied to a specific level." },
  GF0906: { es: "Transporte escolar, comedores, residencias y otros servicios de apoyo al alumnado.", en: "School transport, meals, boarding and other student support services." },
  GF1001: { es: "Prestaciones por baja por enfermedad o incapacidad, temporal o permanente, y servicios para personas con discapacidad.", en: "Benefits for sickness or disability, temporary or permanent, and services for people with disabilities." },
  GF1002: { es: "Pensiones de jubilación y servicios para personas mayores, como residencias, ayuda a domicilio o atención a la dependencia.", en: "Retirement pensions and services for older people, such as care homes, home help or long-term care." },
  GF1003: { es: "Pensiones de viudedad y orfandad y otras ayudas a familiares de personas fallecidas.", en: "Widow's, widower's and orphan's pensions and other support for relatives of deceased people." },
  GF1004: { es: "Prestaciones por nacimiento y cuidado de hijos, ayudas a familias y servicios como escuelas infantiles o centros de acogida.", en: "Birth and childcare benefits, family allowances and services such as nurseries or children's homes." },
  GF1005: { es: "Prestaciones y subsidios por desempleo y otras ayudas a personas sin trabajo.", en: "Unemployment benefits and allowances and other support for people out of work." },
  GF1006: { es: "Ayudas a los hogares para pagar el alquiler o la vivienda.", en: "Support for households to pay rent or housing costs." },
  GF1007: { es: "Rentas mínimas, como el ingreso mínimo vital, y otras ayudas y servicios para personas en riesgo de pobreza o exclusión.", en: "Minimum income schemes and other benefits and services for people at risk of poverty or social exclusion." },
};

const FUNC: Record<string, Def> = {
  GF01: { es: "los servicios públicos generales", en: "general public services" },
  GF02: { es: "la defensa", en: "defence" },
  GF03: { es: "el orden público y la seguridad", en: "public order and safety" },
  GF04: { es: "los asuntos económicos", en: "economic affairs" },
  GF05: { es: "la protección del medio ambiente", en: "environmental protection" },
  GF06: { es: "la vivienda y los servicios comunitarios", en: "housing and community amenities" },
  GF07: { es: "la salud", en: "health" },
  GF08: { es: "el ocio, la cultura y la religión", en: "recreation, culture and religion" },
  GF09: { es: "la educación", en: "education" },
  GF10: { es: "la protección social", en: "social protection" },
};
// Último dígito de los grupos de I+D y «n.c.o.p.» en cada división.
const RD: Record<string, string> = { GF01: "5", GF02: "4", GF03: "5", GF04: "8", GF05: "5", GF06: "5", GF07: "5", GF08: "5", GF09: "7", GF10: "8" };
const NEC: Record<string, string> = { GF02: "5", GF03: "6", GF04: "9", GF05: "6", GF06: "6", GF07: "6", GF08: "6", GF09: "8", GF10: "9" };

export function groupDef(code: string, lang: Lang): string | null {
  if (D[code]) return D[code][lang];
  const div = code.slice(0, 4), last = code.slice(5);
  const f = FUNC[div]?.[lang];
  if (!f || code.length !== 6) return null;
  if (RD[div] === last) return lang === "es" ? `Investigación aplicada y desarrollo experimental relacionados con ${f}.` : `Applied research and experimental development related to ${f}.`;
  if (NEC[div] === last) return lang === "es"
    ? `Gasto en ${f} que no se puede asignar a los demás grupos, como la administración, coordinación y planificación general.`
    : `Spending on ${f} that cannot be assigned to the other groups, such as general administration, coordination and planning.`;
  return null;
}
