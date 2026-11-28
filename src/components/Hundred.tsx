import { useLang } from "../i18n";
import { colorVar, shortName } from "../lib/cofog";
import { fmtMetric, type ViewMetric } from "../lib/fmtMetric";
import type { FlowItem } from "../lib/sankey";
import { CatIcon } from "./ui";

/** Versión móvil: barra de 100 € y filas desplegables (misma información que el Sankey). */
export function Hundred({ items, groupsOf, metric, valueOf, share, labelOf, othersLabel, selected, open, onSelect }: {
  items: FlowItem[];
  groupsOf: (code: string) => FlowItem[];
  metric: ViewMetric;
  valueOf: (code: string) => number | null;
  share: (code: string) => number;
  labelOf: (code: string) => string;
  othersLabel: (division: string) => string;
  selected: string | null;
  open: string | null;
  onSelect: (code: string) => void;
}) {
  const lang = useLang();
  const max = Math.max(...items.map((d) => share(d.code)));
  return (
    <div className="hundred">
      <div className="strip" aria-hidden="true">
        {items.map((d) => <span key={d.code} style={{ flexGrow: Math.max(0, share(d.code)), background: colorVar(d.code) }} />)}
      </div>
      <ul className="rows">
        {items.map((d) => {
          const isOpen = open === d.code;
          const name = shortName(d.code, lang, labelOf(d.code));
          return (
            <li key={d.code} className={isOpen ? "open" : undefined}>
              <button type="button" className={`row${selected === d.code ? " sel" : ""}`} aria-expanded={isOpen}
                onClick={() => onSelect(d.code)}>
                <span className="ic" style={{ color: colorVar(d.code) }}><CatIcon code={d.code} /></span>
                <span className="name">{name}</span>
                <span className="v display">{fmtMetric(valueOf(d.code), metric, lang)}</span>
                <span className="meter"><i style={{ width: `${(100 * share(d.code)) / max}%`, background: colorVar(d.code) }} /></span>
              </button>
              {isOpen && (
                <ul className="sub">
                  {groupsOf(d.code).map((g) => (
                    <li key={g.code}>
                      <button type="button" className={`subrow${selected === g.code ? " sel" : ""}`} onClick={() => onSelect(g.code)} disabled={g.code === "OTHERS"}>
                        <span>{g.code === "OTHERS" ? othersLabel(d.code) : labelOf(g.code)}</span>
                        <span className="v">{fmtMetric(valueOf(g.code), metric, lang)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
