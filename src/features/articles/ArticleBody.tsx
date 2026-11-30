import type { Topic } from "../../data/topics";
import { Link } from "react-router";
import type { SavedHighlight } from "../../lib/highlights";
import MarkedText from "../highlights/MarkedText";
import ArticleVisuals from "./ArticleVisuals";

type ArticleBodyProps = {
  topic: Topic;
  /** Destaques da pessoa logada neste artigo. */
  highlights: SavedHighlight[];
  onRemoveHighlight: (highlightId: string) => void;
};

/**
 * Conteúdo completo de um artigo. Os ids dos blocos (`data-highlight-block-id`)
 * não devem mudar: é por eles que os destaques já salvos são reencontrados.
 */
export default function ArticleBody({
  topic,
  highlights,
  onRemoveHighlight,
}: ArticleBodyProps) {
  const { id } = topic;

  return (
    <article id={id} data-highlight-scope={id}>
      <p
        id={`${id}--summary`}
        data-highlight-block-id={`${id}--summary`}
        className="reading-text border-l-4 border-brand-500 pl-5 font-medium text-slate-800"
      >
        <MarkedText
          text={topic.summary}
          blockId={`${id}--summary`}
          highlights={highlights}
          onRemove={onRemoveHighlight}
        />
      </p>

      {topic.visual && (
        <div className="mt-8">
          <ArticleVisuals visual={topic.visual} />
        </div>
      )}

      <div className="mt-10 space-y-12">
        {topic.content.map((section) => (
          <section key={section.id} id={section.id}>
            <h2 className="reading-heading mb-4 font-semibold leading-tight text-slate-950">
              {section.heading}
            </h2>

            {section.paragraphs?.map((paragraph, index) => {
              const blockId = `${id}--${section.id}--p-${index}`;

              return (
                <p
                  key={blockId}
                  id={blockId}
                  data-highlight-block-id={blockId}
                  className="reading-text mb-4 text-slate-700 last:mb-0"
                >
                  <MarkedText
                    text={paragraph}
                    blockId={blockId}
                    highlights={highlights}
                    onRemove={onRemoveHighlight}
                  />
                </p>
              );
            })}

            {section.points && (
              <ul className="list-disc space-y-3 pl-6 text-slate-700 marker:text-brand-600">
                {section.points.map((point, index) => {
                  const blockId = `${id}--${section.id}--li-${index}`;

                  return (
                    <li
                      key={blockId}
                      id={blockId}
                      data-highlight-block-id={blockId}
                      className="reading-text pl-1"
                    >
                      <MarkedText
                        text={point}
                        blockId={blockId}
                        highlights={highlights}
                        onRemove={onRemoveHighlight}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      {topic.note && (
        <aside className="reading-text-sm mt-12 rounded-2xl border border-brand-200 bg-brand-50 p-5 text-slate-800">
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-brand-800">
            Ponto de atenção
          </p>
          {topic.note}
        </aside>
      )}

      {id === "seguranca" && (
        <aside className="mt-8 rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:p-6">
          <h2 className="font-display text-xl font-semibold text-slate-950">
            Antes de iniciar a aplicação
          </h2>
          <p className="reading-text-sm mt-2 text-slate-700">
            Revise os pontos de segurança com o checklist antes de usar o aparelho.
          </p>
          <Link
            to="/seguranca"
            className="mt-4 inline-flex rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800"
          >
            Abrir checklist de segurança →
          </Link>
        </aside>
      )}

      {topic.resources && topic.resources.length > 0 && (
        <section
          aria-labelledby={`${id}-resources-title`}
          className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:p-6"
        >
          <h2
            id={`${id}-resources-title`}
            className="mb-3 font-display text-xl font-semibold text-slate-950"
          >
            Recurso complementar
          </h2>
          <ul className="space-y-3">
            {topic.resources.map((resource) => (
              <li key={resource.href}>
                <a
                  href={resource.href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
                >
                  {resource.title}
                </a>
                <p className="reading-text-sm mb-0 mt-1 text-slate-700">
                  {resource.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {topic.references.length > 0 && (
        <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <summary className="font-semibold text-slate-900">
            Referências ({topic.references.length})
          </summary>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 marker:text-brand-600">
            {topic.references.map((reference) => (
              <li key={reference.href}>
                <a
                  href={reference.href}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-brand-600 underline-offset-2 hover:text-brand-800"
                >
                  {reference.citation}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
