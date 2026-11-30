import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { TopicContent } from "../../data/topics";

type ArticleTocProps = {
  sections: TopicContent[];
};

/** Lista de seções do artigo, destacando a que está sendo lida. */
export default function ArticleToc({ sections }: ArticleTocProps) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => element !== null);

    if (elements.length === 0 || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]) setActiveId(visible[0].target.id);
      },
      // Considera "atual" a seção que cruza a faixa superior da tela.
      { rootMargin: "-96px 0px -65% 0px" }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label="Seções deste artigo">
      <ol className="space-y-1 border-l border-slate-200">
        {sections.map((section) => {
          const active = section.id === activeId;

          return (
            <li key={section.id}>
              <Link
                to={{ hash: `#${section.id}` }}
                replace
                aria-current={active ? "location" : undefined}
                className={`-ml-px block border-l-2 py-1.5 pl-4 pr-2 text-sm leading-5 transition ${
                  active
                    ? "border-brand-600 font-semibold text-brand-800"
                    : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {section.heading}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
