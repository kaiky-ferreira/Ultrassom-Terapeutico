import { Outlet } from "react-router";
import BackToTopButton from "../components/ui/BackToTopButton";
import AccessibilityWidget from "../features/accessibility/AccessibilityWidget";
import ScrollManager from "./ScrollManager";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

/** Estrutura comum às páginas públicas: cabeçalho, conteúdo e rodapé. */
export default function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only z-[100] rounded-lg bg-white px-4 py-2 font-semibold text-brand-800 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Pular para o conteúdo
      </a>

      <ScrollManager />
      <SiteHeader />

      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      <SiteFooter />
      <BackToTopButton />
      <AccessibilityWidget />
    </div>
  );
}
