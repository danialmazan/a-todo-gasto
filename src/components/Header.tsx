import { useEffect, useState } from "react";
import { SECTION_IDS, useT, type Lang, type SectionId } from "../i18n";
import { useLocationTick } from "../lib/url";
import { Logo } from "./Logo";

function toggleTheme() {
  const r = document.documentElement;
  r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("tema", r.dataset.theme); } catch { /* sin almacenamiento */ }
}

const remember = (l: Lang) => { try { localStorage.setItem("idioma", l); } catch { /* sin almacenamiento */ } };

/** Sección visible (para marcarla en la navegación compacta). */
function useActiveSection(): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null);
  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id as SectionId);
    }, { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
  return active;
}

/** Barra superior fina y siempre visible. Al dejar atrás la apertura (#inicio) pasa a modo compacto
 *  y muestra la navegación por secciones. */
export function Header({ lang }: { lang: Lang }) {
  const t = useT();
  useLocationTick();
  const [compact, setCompact] = useState(false);
  const active = useActiveSection();
  useEffect(() => {
    const hero = document.getElementById("inicio");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  });
  const base = import.meta.env.BASE_URL;
  const q = location.search + location.hash;
  const home = lang === "es" ? base : `${base}en/`;
  const toTop = (e: React.MouseEvent) => {
    if (location.pathname !== home) return;
    e.preventDefault();
    history.replaceState(history.state, "", location.pathname + location.search);
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <header className="topbar" data-compact={compact}>
      <div className="row">
        <a className="brand" href={home} onClick={toTop} aria-label={t.irArriba}>
          <span className="word">{t.titulo}</span><Logo />
        </a>
        <nav className="sections" aria-label={t.secciones}>
          {SECTION_IDS.map((id) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>{t.sec[id].corto}</a>
          ))}
        </nav>
        <div className="tools">
          <nav className="lang" aria-label={t.idioma}>
            <a href={`${base}${q}`} lang="es" hrefLang="es" aria-current={lang === "es"} title="Español" onClick={() => remember("es")}>ES</a>
            <a href={`${base}en/${q}`} lang="en" hrefLang="en" aria-current={lang === "en"} title="English" onClick={() => remember("en")}>EN</a>
          </nav>
          <button type="button" className="theme" onClick={toggleTheme} aria-label={t.tema} title={t.tema}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="7" /><path d="M12 5v14a7 7 0 0 0 0-14z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
