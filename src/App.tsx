import { useEffect } from "react";
import { useCore } from "./data";
import { LangCtx, useT, type Lang } from "./i18n";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { Opening } from "./components/Opening";
import { WhatSection } from "./components/WhatSection";
import { ChangeSection } from "./components/ChangeSection";
import { EuropeSection } from "./components/EuropeSection";
import { ContextSection } from "./components/ContextSection";
import { MethodSection } from "./components/MethodSection";
import { CatModalProvider } from "./components/CatModal";

export function App({ lang }: { lang: Lang }) {
  return (
    <LangCtx.Provider value={lang}>
      <Shell lang={lang} />
    </LangCtx.Provider>
  );
}

function Shell({ lang }: { lang: Lang }) {
  const t = useT();
  const { data, error } = useCore();
  // Al llegar con #ancla, desplazarse cuando las secciones existan.
  useEffect(() => {
    if (!data || !location.hash) return;
    const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
    const ts = [0, 400].map((ms) => setTimeout(go, ms));
    return () => ts.forEach(clearTimeout);
  }, [data]);
  return (
    <CatModalProvider data={data}>
      <Header lang={lang} />
      <main>
        <Opening data={data} />
        {error && <p className="status" role="alert">{t.error}</p>}
        {!data && !error && <p className="status">{t.cargando}</p>}
        {data && <WhatSection data={data} />}
        {data && <ChangeSection data={data} />}
        {data && <EuropeSection data={data} />}
        {data && <ContextSection data={data} />}
        {data && <MethodSection data={data} />}
      </main>
      <Footer />
    </CatModalProvider>
  );
}
