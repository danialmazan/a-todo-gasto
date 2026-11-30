/** Colores de país para las líneas de C2: representativos cuando es posible (rojo España, azul Francia,
 *  negro Alemania, naranja Países Bajos…). Si dos países seleccionados coinciden, el segundo toma el
 *  siguiente color libre de una paleta de reserva. La UE27 se dibuja aparte (tinta, discontinua). */
const BASE: Record<string, string> = {
  ES: "#D62828", FR: "#2457D6", DE: "var(--ink)", IT: "#1E9B4B", PT: "#00A6A6", NL: "#F07B1A",
  BE: "#D9A400", IE: "#17A398", EL: "#4C9BE8", AT: "#C2185B", DK: "#A4161A", FI: "#7BAFD4",
  SE: "#0A6FB5", NO: "#6A1B9A", PL: "#E8467C", CH: "#E53935", CZ: "#3D5A98", HU: "#43A047",
};
const FALLBACK = ["#9B59B6", "#1ABC9C", "#E67E22", "#8D99AE", "#E74C3C", "#5DADE2", "#C9A227", "#AF7AC5", "#2E8B57", "#CD5C5C"];

export function countryColors(geos: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set<string>();
  // España primero: su rojo nunca se cede.
  const order = [...geos].sort((a, b) => (a === "ES" ? -1 : b === "ES" ? 1 : 0));
  for (const g of order) {
    let c = BASE[g];
    if (!c || used.has(c)) c = FALLBACK.find((f) => !used.has(f)) ?? "var(--muted)";
    out[g] = c;
    used.add(c);
  }
  return out;
}
