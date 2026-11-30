import { useMemo, useState } from "react";
import { useLang, useT } from "../i18n";
import { colorVar, shortName } from "../lib/cofog";
import { fmtMetric, type ViewMetric } from "../lib/fmtMetric";
import { useReducedMotion, useWidth } from "../lib/hooks";
import { layout, type FlowItem } from "../lib/sankey";

export interface SankeyProps {
  items: FlowItem[];                 // divisiones (valores ya interpolados)
  open: { code: string; groups: FlowItem[] } | null;
  scale: number;                     // 0–1
  selected: string | null;
  labelValue: (code: string) => number | null;
  labelOf: (code: string) => string; // nombre oficial (de los datos)
  othersLabel: (division: string) => string;
  metric: ViewMetric;
  share: (code: string) => number;   // fracción del total (o de su división, para grupos)
  onSelect: (code: string) => void;
  onBack: () => void;
  title: string;
  /** Alto del dibujo (px). En escritorio se ajusta al de la ficha de al lado. */
  height?: number;
}

/** Sankey horizontal (escritorio y tableta). Total → divisiones → grupos de la división abierta. */
export function Sankey(p: SankeyProps) {
  const t = useT(), lang = useLang();
  const reduce = useReducedMotion();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const W = Math.max(width, 560), H = Math.max(420, p.height ?? 500), nodeW = 12;
  const opened = !!p.open;
  const o = useMemo(() => ({
    width: W, height: H, nodeW, gap: 5, scale: p.scale,
    x0: 34, x1: opened ? Math.round(W * 0.26) : Math.round(W * 0.42), x2: Math.round(W * 0.5),
  }), [W, H, p.scale, opened]);
  const { nodes, ribbons } = layout(p.items, p.open, o);
  const focus = hover ?? p.open?.code ?? null;
  const isDim = (code: string) => {
    if (!focus) return false;
    const div = code.slice(0, 4);
    return div !== focus.slice(0, 4);
  };
  const total = nodes[0];
  // Etiquetas separadas al menos 14 px (las funciones pequeñas quedan muy juntas).
  const labelY = new Map<string, number>();
  {
    const ls = nodes.slice(1).filter((n) => n.code.length === 4 || opened).map((n) => ({ code: n.code, y: n.y + Math.max(n.h, 1) / 2 }));
    for (const grp of [ls.filter((l) => l.code.length === 4), ls.filter((l) => l.code.length !== 4)]) {
      for (let i = 1; i < grp.length; i++) if (grp[i].y - grp[i - 1].y < 14) grp[i].y = grp[i - 1].y + 14;
      grp.forEach((l) => labelY.set(l.code, l.y));
    }
  }

  return (
    <div className="sankey-wrap" ref={ref}>
      <svg className="sankey" viewBox={`0 -14 ${W} ${H + 28}`} role="group" aria-label={p.title}>
        {/* cintas */}
        {ribbons.map((r) => {
          const isGroup = r.from !== "TOTAL";
          return <path key={r.from + r.code} className="rib" d={r.d}
            fill={isGroup ? `color-mix(in srgb, ${colorVar(r.code)} 70%, var(--bg))` : colorVar(r.code)}
            opacity={isDim(r.code) ? 0.1 : isGroup ? 0.5 : 0.38} />;
        })}
        {/* partículas: solo flujos destacados (o todos si no hay foco) */}
        {!reduce && ribbons.filter((r) => r.from === "TOTAL" && (!focus || r.code === focus.slice(0, 4))).map((r) => {
          const n = Math.max(3, Math.min(28, Math.round(r.h / 5)));
          return Array.from({ length: n }, (_, i) => {
            const dur = 2.6 + ((i * 7) % 9) * 0.2;
            return (
              <circle key={`${r.code}-${i}`} r={1.7} fill={colorVar(r.code)} className="particle"
                transform={`translate(0 ${(((i * 0.618) % 1) - 0.5) * r.h * 0.8})`}>
                <animateMotion dur={`${dur}s`} begin={`${-(i / n) * dur}s`} repeatCount="indefinite" path={r.mid} />
              </circle>
            );
          });
        })}
        {/* total */}
        <rect x={total.x} y={total.y} width={nodeW} height={total.h} fill="var(--ink)" rx={2} />
        <text className="lbl strong" transform={`translate(${total.x - 10} ${total.y + total.h / 2}) rotate(-90)`} textAnchor="middle">{t.a.total}</text>
        {/* nodos */}
        {nodes.slice(1).map((n) => {
          const isGroup = n.code.length > 4;
          const dim = isDim(n.code);
          const name = n.code === "OTHERS" ? p.othersLabel(p.open?.code ?? "") : shortName(n.code, lang, p.labelOf(n.code));
          const showLabel = isGroup || !opened || n.code === p.open?.code;
          const sel = p.selected === n.code;
          const ly = labelY.get(n.code) ?? n.y + Math.max(n.h, 1) / 2;
          const clickable = n.code !== "OTHERS";
          const share = p.share(n.code);
          return (
            <g key={n.code} className={`node${sel ? " sel" : ""}`} opacity={dim ? 0.35 : 1}
              tabIndex={clickable ? 0 : -1} role={clickable ? "button" : undefined}
              aria-pressed={clickable ? sel : undefined}
              aria-label={`${name}: ${fmtMetric(p.labelValue(n.code), p.metric, lang)}, ${fmtMetric(share * 100, "pct_total", lang)}`}
              onClick={() => clickable && p.onSelect(n.code)}
              onKeyDown={(e) => { if (clickable && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); p.onSelect(n.code); } }}
              onMouseEnter={() => !isGroup && setHover(n.code)} onMouseLeave={() => setHover(null)}>
              <rect x={n.x} y={n.y} width={nodeW} height={Math.max(n.h, 1)} rx={1.5}
                fill={isGroup ? `color-mix(in srgb, ${colorVar(n.code)} 80%, var(--bg))` : colorVar(n.code)} />
              {sel && <rect className="sel-ring" x={n.x - 3} y={n.y - 3} width={nodeW + 6} height={Math.max(n.h, 1) + 6} rx={3} />}
              {/* zona de pulsación generosa */}
              <rect x={n.x - 6} y={n.y - 3} width={isGroup || !opened ? W - n.x : nodeW + 12} height={Math.max(n.h, 16) + 6} fill="transparent" />
              {showLabel && !(opened && n.code === p.open?.code) && (() => {
                const val = fmtMetric(p.labelValue(n.code), p.metric, lang);
                const sh = p.metric !== "c100" ? fmtMetric(share * 100, "pct_total", lang) : "";
                // Caracteres que caben a la derecha del nodo (≈7,2 px por carácter a 13 px).
                const room = Math.floor((W - n.x - nodeW - 10) / 7.2);
                const showShare = !!sh && room - val.length - sh.length - 4 >= name.length; // el nombre tiene prioridad sobre el %
                const nameRoom = room - val.length - (showShare ? sh.length + 2 : 0) - 2;
                return (
                  <text className="lbl" x={n.x + nodeW + 8} y={ly + 4.5}>
                    <tspan className="strong">{trim(name, Math.max(8, nameRoom))}</tspan>
                    <tspan className="val" dx={6}>{val}</tspan>
                    {showShare && <tspan className="val soft" dx={6}>{sh}</tspan>}
                    {trim(name, Math.max(8, nameRoom)) !== name && <title>{name}</title>}
                  </text>
                );
              })()}
              {opened && n.code === p.open?.code && (
                <text className="lbl strong" x={n.x + nodeW / 2} y={n.y - 8} textAnchor="middle">{name}</text>
              )}
            </g>
          );
        })}
      </svg>
      {opened && <button type="button" className="back" onClick={p.onBack}>← {t.a.volver}</button>}
    </div>
  );
}

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
