/** Geometría del Sankey de gasto: total → divisiones → (opcional) grupos de una división.
 *  Función pura para poder testearla y animarla (se recalcula en cada fotograma). */
export interface FlowItem { code: string; value: number }
export interface Node { code: string; x: number; y: number; h: number; value: number }
export interface Ribbon { code: string; from: string; to: string; d: string; mid: string; h: number }

export interface SankeyOpts {
  width: number; height: number; nodeW: number; gap: number;
  /** Fracción de la altura útil que ocupa el total (para comparar años o métricas). */
  scale: number;
  x0: number; x1: number; x2: number;
}

const ribbonPath = (xa: number, ya: number, xb: number, yb: number, h: number) => {
  const xm = (xa + xb) / 2;
  return `M${xa} ${ya}C${xm} ${ya},${xm} ${yb},${xb} ${yb}L${xb} ${yb + h}C${xm} ${yb + h},${xm} ${ya + h},${xa} ${ya + h}Z`;
};
const midPath = (xa: number, ya: number, xb: number, yb: number) => {
  const xm = (xa + xb) / 2;
  return `M${xa} ${ya}C${xm} ${ya},${xm} ${yb},${xb} ${yb}`;
};

export function layout(items: FlowItem[], open: { code: string; groups: FlowItem[] } | null, o: SankeyOpts) {
  const total = items.reduce((s, d) => s + Math.max(0, d.value), 0);
  const usable = o.height - o.gap * (items.length - 1);
  const k = total > 0 ? (usable * o.scale) / total : 0;
  const top = (o.height - (total * k + o.gap * (items.length - 1))) / 2;
  const totalNode: Node = { code: "TOTAL", x: o.x0, y: top + (o.gap * (items.length - 1)) / 2, h: total * k, value: total };
  const nodes: Node[] = [totalNode];
  const ribbons: Ribbon[] = [];
  let y = top, src = totalNode.y;
  for (const d of items) {
    const h = Math.max(0, d.value) * k;
    nodes.push({ code: d.code, x: o.x1, y, h, value: d.value });
    ribbons.push({ code: d.code, from: "TOTAL", to: d.code, h,
      d: ribbonPath(o.x0 + o.nodeW, src, o.x1, y, h), mid: midPath(o.x0 + o.nodeW, src + h / 2, o.x1, y + h / 2) });
    if (open && open.code === d.code) {
      const gTotal = open.groups.reduce((s, g) => s + Math.max(0, g.value), 0);
      const gUsable = o.height - o.gap * (open.groups.length - 1);
      const gk = gTotal > 0 ? gUsable / gTotal : 0;
      let gy = 0, sy = y;
      for (const g of open.groups) {
        const gh = Math.max(0, g.value) * gk;
        const sh = gTotal > 0 ? (h * Math.max(0, g.value)) / gTotal : 0;
        nodes.push({ code: g.code, x: o.x2, y: gy, h: gh, value: g.value });
        // La cinta división → grupo mide sh en el origen (escala del total) y gh en el destino (escala ampliada).
        const xa = o.x1 + o.nodeW, xm = (xa + o.x2) / 2;
        ribbons.push({ code: g.code, from: d.code, to: g.code, h: sh,
          d: `M${xa} ${sy}C${xm} ${sy},${xm} ${gy},${o.x2} ${gy}L${o.x2} ${gy + gh}C${xm} ${gy + gh},${xm} ${sy + sh},${xa} ${sy + sh}Z`,
          mid: midPath(xa, sy + sh / 2, o.x2, gy + gh / 2) });
        gy += gh + o.gap; sy += sh;
      }
    }
    y += h + o.gap; src += h;
  }
  return { nodes, ribbons, total };
}

/** Agrupa en «Otros» los grupos que no llegan a `min` (fracción) de su división. */
export function groupSmall(groups: FlowItem[], min = 0.02): { shown: FlowItem[]; others: FlowItem[] } {
  const pos = groups.filter((g) => g.value > 0).sort((a, b) => b.value - a.value);
  const total = pos.reduce((s, g) => s + g.value, 0);
  const shown = pos.filter((g) => g.value / total >= min);
  const others = pos.filter((g) => g.value / total < min);
  if (others.length === 1) return { shown: pos, others: [] }; // un solo «otro» se muestra por su nombre
  if (others.length) shown.push({ code: "OTHERS", value: others.reduce((s, g) => s + g.value, 0) });
  return { shown, others };
}
