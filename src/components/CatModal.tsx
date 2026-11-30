import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CoreData } from "../data";
import { useT } from "../i18n";
import { SpainSeries } from "../lib/metrics";
import { CategoryCard } from "./CategoryCard";

/** Ficha emergente de una categoría de gasto, accesible desde cualquier nombre de categoría de la web
 *  (salvo los elementos de gráficos que filtran o seleccionan). */
const Ctx = createContext<((code: string) => void) | null>(null);

export function CatModalProvider({ data, children }: { data?: CoreData; children: ReactNode }) {
  const [code, setCode] = useState<string | null>(null);
  const open = useCallback((c: string) => setCode(c), []);
  return (
    <Ctx.Provider value={data ? open : null}>
      {children}
      {data && code && <CatDialog data={data} code={code} onClose={() => setCode(null)} onOpen={setCode} />}
    </Ctx.Provider>
  );
}

function CatDialog({ data, code, onClose, onOpen }: { data: CoreData; code: string; onClose: () => void; onOpen: (c: string) => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const s = useMemo(() => new SpainSeries(data.spain), [data]);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="cat-dialog" aria-label={t.ficha.dialogo} onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <Ctx.Provider value={onOpen}>
        <CategoryCard code={code} year={s.last} s={s} meta={data.meta} onClose={() => ref.current?.close()} showChildren />
      </Ctx.Provider>
    </dialog>
  );
}

/** Abre la ficha de una categoría (o null si aún no hay datos). */
export const useCatOpen = () => useContext(Ctx);

/** Nombre de categoría que abre su ficha. Fuera del proveedor (sin datos) es texto normal. */
export function CatLink({ code, children }: { code: string; children: ReactNode }) {
  const open = useContext(Ctx);
  const t = useT();
  if (!open || code === "OTHERS") return <>{children}</>;
  return (
    <button type="button" className="cat-link" onClick={(e) => { e.stopPropagation(); open(code); }} title={t.ficha.abrir}>
      {children}
    </button>
  );
}

/** Texto con marcas [[CÓDIGO|nombre]] (de las frases automáticas) convertidas en enlaces a la ficha. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/\[\[(\w+)\|([^\]]+)\]\]/);
  return <>{parts.map((p, i) => (i % 3 === 1 ? <CatLink key={i} code={p}>{parts[i + 1]}</CatLink> : i % 3 === 2 ? null : p))}</>;
}

export const stripMarks = (text: string) => text.replace(/\[\[\w+\|([^\]]+)\]\]/g, "$1");
