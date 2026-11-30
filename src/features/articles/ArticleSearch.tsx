import { useId, useMemo, useState } from "react";
import { Link } from "react-router";
import { topics } from "../../data/topics";
import { articlePath, normalizeText } from "./utils";

type SearchResult = {
  topicId: string;
  topicLabel: string;
  sectionId: string;
  heading: string;
};

const MAX_RESULTS = 8;

/** Índice de busca montado uma única vez: um item por seção de cada artigo. */
const searchIndex = topics.flatMap((topic) =>
  topic.content.map((section) => ({
    result: {
      topicId: topic.id,
      topicLabel: topic.label,
      sectionId: section.id,
      heading: section.heading,
    } satisfies SearchResult,
    haystack: normalizeText(
      [
        topic.label,
        topic.title,
        topic.summary,
        section.heading,
        ...(section.paragraphs ?? []),
        ...(section.points ?? []),
      ].join(" ")
    ),
  }))
);

export default function ArticleSearch({ className = "" }: { className?: string }) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const normalizedQuery = normalizeText(query.trim());

  const results = useMemo(
    () =>
      normalizedQuery
        ? searchIndex
            .filter((entry) => entry.haystack.includes(normalizedQuery))
            .map((entry) => entry.result)
        : [],
    [normalizedQuery]
  );
  const visibleResults = results.slice(0, MAX_RESULTS);

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={inputId} className="sr-only">
        Pesquisar nos títulos e no conteúdo dos artigos
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setQuery("");
        }}
        placeholder="Buscar por assunto ou termo..."
        className="w-full rounded-2xl border border-slate-300 bg-white py-4 pl-12 pr-4 text-base text-slate-800 shadow-card outline-none transition placeholder:text-slate-500 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
      >
        <circle cx="10.8" cy="10.8" r="6.3" />
        <path d="m15.5 15.5 4 4" />
      </svg>

      {normalizedQuery && (
        <div
          role="region"
          aria-label="Resultados da pesquisa"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-xl"
        >
          {visibleResults.length > 0 ? (
            <ul className="space-y-1">
              {visibleResults.map((result) => (
                <li key={result.sectionId}>
                  <Link
                    to={articlePath(result.topicId, result.sectionId)}
                    className="block rounded-xl px-3 py-2.5 hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
                  >
                    <span className="block text-sm font-semibold text-slate-900">
                      {result.heading}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-600">
                      {result.topicLabel}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="m-0 px-3 py-3 text-sm text-slate-600">
              Nenhum resultado encontrado.
            </p>
          )}
          {results.length > visibleResults.length && (
            <p className="m-0 px-3 py-2 text-xs text-slate-600">
              Mostrando os primeiros {visibleResults.length} de {results.length}{" "}
              resultados.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
