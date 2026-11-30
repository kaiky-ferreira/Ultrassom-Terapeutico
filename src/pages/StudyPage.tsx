import { useState } from "react";
import { Link, useParams } from "react-router";
import Container from "../components/ui/Container";
import { topics } from "../data/topics";
import ArticleBody from "../features/articles/ArticleBody";
import { findTopic, getReadingMinutes } from "../features/articles/utils";
import { useAuth } from "../features/auth/useAuth";
import ChatPanel from "../features/chat/ChatPanel";
import HighlightSelectionButton from "../features/highlights/HighlightSelectionButton";
import { useHighlights } from "../features/highlights/useHighlights";
import NotesPanel from "../features/notes/NotesPanel";
import { getStudied, toggleStudied } from "../lib/accountStore";
import NotFoundPage from "./NotFoundPage";

type Tab = "notas" | "assistente";

/** Área de estudos: artigo, anotações e assistente de IA lado a lado. */
export default function StudyPage() {
  const { articleId } = useParams();
  const { user } = useAuth();
  const { highlights, remove } = useHighlights();
  const [tab, setTab] = useState<Tab>("notas");
  const userId = user?.id ?? "";
  const [studied, setStudied] = useState<string[]>(() => getStudied(userId));

  const topic = articleId ? findTopic(articleId) : topics[0];
  if (!topic) return <NotFoundPage />;

  const isStudied = studied.includes(topic.id);
  const percent = Math.round((studied.length / topics.length) * 100);

  function toggle() {
    if (!topic) return;
    toggleStudied(userId, topic.id);
    setStudied(getStudied(userId));
  }

  return (
    <>
      <title>{`Estudos: ${topic.label} — Ultrassom Terapêutico`}</title>
      <HighlightSelectionButton />

      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
                Área de estudos
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950">
                Leia, anote e tire dúvidas no mesmo lugar
              </h1>
            </div>

            <div className="w-full max-w-xs">
              <p className="mb-1 flex justify-between text-sm font-semibold text-slate-700">
                <span>Seu progresso</span>
                <span>
                  {studied.length} de {topics.length}
                </span>
              </p>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                aria-label="Artigos estudados"
                className="h-2.5 overflow-hidden rounded-full bg-slate-200"
              >
                <div
                  className="h-full rounded-full bg-brand-600 transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>

          <nav aria-label="Artigos para estudar" className="mt-6 flex flex-wrap gap-2">
            {topics.map((item) => {
              const current = item.id === topic.id;
              const done = studied.includes(item.id);

              return (
                <Link
                  key={item.id}
                  to={`/estudos/${item.id}`}
                  aria-current={current ? "page" : undefined}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    current
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:border-brand-400"
                  }`}
                >
                  {done && <span aria-label="estudado">✓ </span>}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </Container>
      </header>

      <Container className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-semibold text-slate-950">{topic.title}</h2>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
            <span>{getReadingMinutes(topic)} min de leitura</span>
            <button
              type="button"
              onClick={toggle}
              aria-pressed={isStudied}
              className={`rounded-full border px-4 py-1.5 font-semibold transition ${
                isStudied
                  ? "border-green-600 bg-green-50 text-green-800"
                  : "border-slate-300 bg-white text-slate-800 hover:border-brand-400"
              }`}
            >
              {isStudied ? "✓ Estudado" : "Marcar como estudado"}
            </button>
          </p>

          <div className="mt-8">
            <ArticleBody
              topic={topic}
              highlights={highlights.filter((item) => item.topic_id === topic.id)}
              onRemoveHighlight={(id) => void remove(id)}
            />
          </div>
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div role="tablist" aria-label="Ferramentas de estudo" className="flex border-b border-slate-200">
              {(
                [
                  ["notas", "Anotações"],
                  ["assistente", "Assistente de IA"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`study-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`study-panel-${id}`}
                  onClick={() => setTab(id)}
                  className={`flex-1 px-4 py-3 text-sm font-semibold transition ${
                    tab === id
                      ? "bg-brand-50 text-brand-900 shadow-[inset_0_-3px_0_var(--color-brand-600)]"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              id={`study-panel-${tab}`}
              aria-labelledby={`study-tab-${tab}`}
              className="h-[min(34rem,calc(100dvh-9rem))] overflow-y-auto"
            >
              {tab === "notas" ? (
                <NotesPanel topicId={topic.id} />
              ) : (
                <ChatPanel className="h-full" />
              )}
            </div>
          </div>
        </aside>
      </Container>
    </>
  );
}
