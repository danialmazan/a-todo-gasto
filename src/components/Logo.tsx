/** Icono «€ en cintas»: el arco del euro en tinta y sus barras abriéndose en cintas
 *  con los colores de las cuatro mayores funciones de gasto. */
export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M30 10.5a14 14 0 1 0 0 27" fill="none" stroke="var(--ink)" strokeWidth="5.2" strokeLinecap="round" />
      <path d="M9 20.5h11c4.5 0 7-3.5 11-3.5h5" fill="none" stroke="var(--c10)" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M9 20.5h11c4.5 0 7 1 11 1h5" fill="none" stroke="var(--c07)" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M9 27.5h11c4.5 0 7 1 11 1h5" fill="none" stroke="var(--c01)" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M9 27.5h11c4.5 0 7 3.5 11 3.5h5" fill="none" stroke="var(--c04)" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}
