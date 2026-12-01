import { useEffect, useRef } from "react";
import { useLocation } from "react-router";





export default function ScrollManager() {

  const { pathname, hash, key } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {

    const behavior: ScrollBehavior =
      previousPathname.current === pathname ? "smooth" : "instant";
    previousPathname.current = pathname;

    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));

      if (target) {

        const isBlock = target.hasAttribute("data-highlight-block-id");
        target.scrollIntoView({ behavior, block: isBlock ? "center" : "start" });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, key]);

  return null;
}
