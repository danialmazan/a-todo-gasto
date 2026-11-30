import { useT } from "../i18n";
import { Logo } from "./Logo";

export function Footer() {
  const t = useT();
  return (
    <footer className="site-footer">
      <a className="author" href="https://danielalmazan.com">danielalmazan.com</a>
      <span className="credit">
        {t.pie} <a href="#metodologia">{t.fuentes}</a>
      </span>
      <span className="fbrand">{t.titulo} <Logo /></span>
    </footer>
  );
}
