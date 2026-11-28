import { fmtDate, useLang, useT } from "../i18n";
import { Logo } from "./Logo";

export function Footer({ built }: { built?: string }) {
  const t = useT(), lang = useLang();
  return (
    <footer className="site-footer">
      <a className="author" href="https://danielalmazan.com">danielalmazan.com</a>
      <span className="credit">
        {t.pie} <a href="#metodologia">{t.fuentes}</a>
        {built && <> · {t.actualizado(fmtDate(built, lang))}</>}
      </span>
      <span className="fbrand">{t.titulo} <Logo /></span>
    </footer>
  );
}
