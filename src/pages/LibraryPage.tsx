import { Link, useSearchParams } from "react-router";
import Container from "../components/ui/Container";
import { topics } from "../data/topics";
import ArticleCard from "../features/articles/ArticleCard";
import { articlePath } from "../features/articles/utils";
import { useAuth } from "../features/auth/useAuth";
import { useFavorites } from "../features/favorites/useFavorites";
import { useHighlights } from "../features/highlights/useHighlights";

type Tab = "favoritos" | "destaques";

function EmptyState({
  children,
  action,
}: {
  children: string;
  action?: { to: string; label: string };
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="mx-auto max-w-md text-base leading-7 text-slate-700">
        {children}
      </p>
      {action && (
        <Link
          to={action.to}
          className="mt-4 inline-block text-base font-semibold text-brand-800 hover:underline"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

/** Área da pessoa logada: artigos favoritos e trechos destacados. */
export default function LibraryPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const favorites = useFavorites();
  const highlights = useHighlights();

  const tab: Tab = params.get("aba") === "destaques" ? "destaques" : "favoritos";

  const favoriteTopics = topics.filter((topic) =>
    favorites.favoriteIds.includes(topic.id)
  );

  const tabs: { id: Tab; label: string; count: number; loading: boolean }[] = [
    {
      id: "favoritos",
      label: "Favoritos",
      count: favoriteTopics.length,
      loading: favorites.loading,
    },
    {
      id: "destaques",
      label: "Destaques",
      count: highlights.highlights.length,
      loading: highlights.loading,
    },
  ];

  return (
    <>
      <title>Minha área — Ultrassom Terapêutico</title>

      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
            Minha área
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">
            Seus favoritos e destaques
          </h1>
          {user?.email && (
            <p className="mt-2 text-base text-slate-600">
              Conectado como {user.email}
            </p>
          )}
        </Container>
      </header>

      <Container className="pt-8">
        <div
          role="tablist"
          aria-label="Suas coleções"
          className="mb-8 inline-flex rounded-xl border border-slate-200 bg-white p-1"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls={`panel-${item.id}`}
              onClick={() =>
                setParams(item.id === "favoritos" ? {} : { aba: item.id }, {
                  replace: true,
                })
              }
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-brand-700 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {item.label}
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                  tab === item.id ? "bg-white/20" : "bg-slate-100"
                }`}
              >
                {item.loading ? "…" : item.count}
              </span>
            </button>
          ))}
        </div>

        {tab === "favoritos" && (
          <section
            role="tabpanel"
            id="panel-favoritos"
            aria-labelledby="tab-favoritos"
          >
            {favorites.error && (
              <p
                role="alert"
                className="mb-4 rounded-xl bg-red-50 p-4 text-base text-red-800"
              >
                Não foi possível carregar os favoritos: {favorites.error}
              </p>
            )}

            {favorites.loading ? (
              <p role="status" className="text-slate-700">
                Carregando favoritos...
              </p>
            ) : favoriteTopics.length === 0 ? (
              <EmptyState action={{ to: "/artigos", label: "Explorar os artigos" }}>
                Você ainda não favoritou nenhum artigo. Toque no coração de um
                artigo para guardá-lo aqui.
              </EmptyState>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {favoriteTopics.map((topic) => (
                  <ArticleCard key={topic.id} topic={topic} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "destaques" && (
          <section
            role="tabpanel"
            id="panel-destaques"
            aria-labelledby="tab-destaques"
          >
            {highlights.error && (
              <p
                role="alert"
                className="mb-4 rounded-xl bg-red-50 p-4 text-base text-red-800"
              >
                Não foi possível carregar os destaques: {highlights.error}
              </p>
            )}

            {highlights.loading ? (
              <p role="status" className="text-slate-700">
                Carregando destaques...
              </p>
            ) : highlights.highlights.length === 0 ? (
              <EmptyState action={{ to: "/artigos", label: "Explorar os artigos" }}>
                Você ainda não salvou nenhum trecho. Selecione uma passagem em
                um artigo para destacá-la.
              </EmptyState>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {highlights.highlights.map((highlight) => {
                  const topic = topics.find(
                    (item) => item.id === highlight.topic_id
                  );

                  return (
                    <article
                      key={highlight.id}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-slate-900">
                          {topic?.label ?? "Artigo"}
                        </span>
                        <button
                          type="button"
                          onClick={() => void highlights.remove(highlight.id)}
                          disabled={highlights.deletingId !== null}
                          aria-label={`Remover destaque: ${highlight.selected_text}`}
                          className="rounded-lg px-2 py-1 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50"
                        >
                          Remover
                        </button>
                      </div>

                      <blockquote className="flex-1 rounded-xl bg-amber-50 p-4 text-base leading-7 text-slate-900">
                        <mark className="bg-amber-200 px-1 text-slate-950">
                          {highlight.selected_text}
                        </mark>
                      </blockquote>

                      <Link
                        to={articlePath(highlight.topic_id, highlight.block_id)}
                        className="mt-4 text-base font-semibold text-brand-800 hover:underline"
                      >
                        Ir ao trecho →
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </Container>
    </>
  );
}
