import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/**
 * Controla a rolagem a cada navegação: vai ao trecho indicado na URL (#hash)
 * ou, ao trocar de página, volta ao topo.
 */
export default function ScrollManager() {
  // `key` muda a cada navegação, então clicar de novo no mesmo link também rola.
  const { pathname, hash, key } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    // Ao mudar de página o salto é imediato; dentro da mesma página, suave.
    const behavior: ScrollBehavior =
      previousPathname.current === pathname ? "smooth" : "instant";
    previousPathname.current = pathname;

    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));

      if (target) {
        // Parágrafos e itens de lista ficam no meio da tela; seções, no topo.
        const isBlock = target.hasAttribute("data-highlight-block-id");
        target.scrollIntoView({ behavior, block: isBlock ? "center" : "start" });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, key]);

  return null;
}
