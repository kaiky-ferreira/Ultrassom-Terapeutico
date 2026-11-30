import { Link, useParams } from "react-router";
import Container from "../components/ui/Container";
import type { Topic } from "../data/topics";
import ArticleBody from "../features/articles/ArticleBody";
import ArticleToc from "../features/articles/ArticleToc";
import ReadingProgress from "../features/articles/ReadingProgress";
import {
  articlePath,
  findTopic,
  getAdjacentTopics,
  getReadingMinutes,
  getTopicNumber,
} from "../features/articles/utils";
import { useAuth } from "../features/auth/useAuth";
import FavoriteButton from "../features/favorites/FavoriteButton";
import HighlightSelectionButton from "../features/highlights/HighlightSelectionButton";
import { useHighlights } from "../features/highlights/useHighlights";
import NotFoundPage from "./NotFoundPage";

export default function ArticlePage() {
  const { articleId } = useParams();
  const topic = findTopic(articleId);

  if (!topic) return <NotFoundPage />;

  // A chave recria a página (índice de seções, progresso) ao trocar de artigo.
  return <ArticleView key={topic.id} topic={topic} />;
}

function PageLink({
  topic,
  direction,
}: {
  topic: Topic;
  direction: "previous" | "next";
}) {
  const next = direction === "next";

  return (
    <Link
      to={articlePath(topic.id)}
      className={`group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-brand-300 hover:shadow-card-hover ${
        next ? "items-end text-right sm:col-start-2" : "items-start text-left"
      }`}
    >
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
        {next ? "Próximo resumo" : "Resumo anterior"}
      </span>
      <span className="mt-2 font-display text-lg font-semibold leading-snug text-slate-950 group-hover:text-brand-800">
        {topic.title}
      </span>
    </Link>
  );
}

function ArticleView({ topic }: { topic: Topic }) {
  const { user } = useAuth();
  const { highlights, remove } = useHighlights();
  const { previous, next } = getAdjacentTopics(topic.id);
  const topicHighlights = highlights.filter(
    (highlight) => highlight.topic_id === topic.id
  );

  return (
    <>
      <title>{`${topic.title} — Ultrassom Terapêutico`}</title>
      <ReadingProgress targetId={topic.id} />
      <HighlightSelectionButton />

      {/* Cabeçalho do artigo */}
      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-10 sm:py-14">
          <nav aria-label="Você está em" className="mb-6 text-sm text-slate-600">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link to="/" className="hover:text-brand-800 hover:underline">
                  Início
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to="/artigos"
                  className="hover:text-brand-800 hover:underline"
                >
                  Resumos
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-slate-900">
                {topic.label}
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
              Resumo {getTopicNumber(topic.id)} · {topic.label}
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight text-slate-950 sm:text-5xl">
              {topic.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-slate-600">
              <span>{getReadingMinutes(topic)} min de leitura</span>
              <span>
                {topic.content.length}{" "}
                {topic.content.length === 1 ? "seção" : "seções"}
              </span>
              <span>
                {topic.references.length}{" "}
                {topic.references.length === 1 ? "referência" : "referências"}
              </span>
              <FavoriteButton
                topicId={topic.id}
                title={topic.title}
                variant="labeled"
                className="sm:ml-2"
              />
            </div>
          </div>
        </Container>
      </header>

      {/* Texto + índice lateral */}
      <Container className="grid gap-10 pt-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
        <div className="min-w-0 max-w-3xl">
          <details className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 lg:hidden">
            <summary className="font-semibold text-slate-900">
              Neste artigo
            </summary>
            <div className="mt-3">
              <ArticleToc sections={topic.content} />
            </div>
          </details>

          <ArticleBody
            topic={topic}
            highlights={topicHighlights}
            onRemoveHighlight={(id) => void remove(id)}
          />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-height)+1.5rem)] space-y-6">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
                Neste artigo
              </p>
              <ArticleToc sections={topic.content} />
            </div>

            <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-slate-800 ring-1 ring-amber-200">
              {user ? (
                "Selecione um trecho de um parágrafo ou item de lista para salvá-lo em Meus destaques."
              ) : (
                <>
                  <Link
                    to="/entrar"
                    state={{ from: { pathname: articlePath(topic.id) } }}
                    className="font-semibold text-brand-800 underline"
                  >
                    Entre na sua conta
                  </Link>{" "}
                  para destacar trechos e salvá-los para revisar depois.
                </>
              )}
            </p>
          </div>
        </aside>
      </Container>

      {/* Navegação entre artigos */}
      <Container className="pt-14">
        <nav
          aria-label="Outros resumos"
          className="grid gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2"
        >
          {previous && <PageLink topic={previous} direction="previous" />}
          {next && <PageLink topic={next} direction="next" />}
        </nav>
        <div className="mt-6 text-center">
          <Link
            to="/artigos"
            className="text-base font-semibold text-brand-800 hover:underline"
          >
            ← Voltar para todos os resumos
          </Link>
        </div>
      </Container>
    </>
  );
}
