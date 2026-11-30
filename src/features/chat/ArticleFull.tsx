import { Link } from "react-router";
import { topics } from "../../data/topics";
import { articlePath } from "../articles/utils";

/** Artigo completo dentro do chat: título, seções e o link para a página dele. */
export default function ArticleFull({
  topicId,
  onNavigate = () => {},
}: {
  topicId: string;
  onNavigate?: () => void;
}) {
  const topic = topics.find((item) => item.id === topicId);
  if (!topic) return null;

  return (
    <div className="mt-3 border-t border-slate-200 pt-3">
      <details className="group">
        <summary className="cursor-pointer text-sm font-semibold text-brand-800">
          Ver resumo completo: {topic.title}
        </summary>

        <div className="mt-3 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-800">
          <p className="font-medium">{topic.summary}</p>

          {topic.content.map((section) => (
            <section key={section.id}>
              <h4 className="font-display font-semibold text-slate-950">
                {section.heading}
              </h4>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-1">
                  {paragraph}
                </p>
              ))}
              {section.points && (
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {topic.note && (
            <p className="rounded-lg bg-amber-50 p-2 text-slate-900">
              <strong>Ponto de atenção:</strong> {topic.note}
            </p>
          )}
        </div>
      </details>

      <Link
        to={articlePath(topic.id)}
        onClick={onNavigate}
        className="mt-2 inline-block text-sm font-semibold text-brand-800 underline underline-offset-2"
      >
        Abrir o resumo →
      </Link>
    </div>
  );
}
