import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import Container from "../../components/ui/Container";
import { useAuth } from "../auth/useAuth";
import ChatPanel from "../chat/ChatPanel";
import NotesManager from "../notes/NotesManager";
import {
  AdminApiError,
  adminCall,
  type Conversation,
  type Thread,
} from "./adminApi";

const time = (ts: number) =>
  new Date(ts).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Caixa de entrada dos profissionais: conversas, respostas e anotações internas. */
export default function AdminInboxPage() {
  const { adminToken, user, signOut } = useAuth();
  const navigate = useNavigate();
  const token = adminToken ?? "";

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [reply, setReply] = useState("");
  const [notes, setNotes] = useState("");
  const [notesState, setNotesState] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<"conversas" | "assistente" | "anotacoes">("conversas");
  const listRef = useRef<HTMLDivElement>(null);

  /** Sessão vencida ou inválida: volta para o login. */
  const handleError = useCallback(
    (caught: unknown) => {
      if (caught instanceof AdminApiError && caught.status === 401) {
        void signOut();
        navigate("/profissional/entrar", { replace: true });
        return;
      }
      setError(caught instanceof Error ? caught.message : "Erro inesperado.");
    },
    [signOut, navigate]
  );

  const loadList = useCallback(async () => {
    try {
      const data = await adminCall<{ conversations: Conversation[] }>(token, {
        action: "admin.list",
      });
      setConversations(data.conversations);
      setError("");
    } catch (caught) {
      handleError(caught);
    }
  }, [token, handleError]);

  const loadThread = useCallback(
    async (id: string, keepNotes: boolean) => {
      try {
        const data = await adminCall<Thread>(token, { action: "admin.thread", visitorId: id });
        setThread(data);
        if (!keepNotes) setNotes(data.notes);
      } catch (caught) {
        handleError(caught);
      }
    },
    [token, handleError]
  );

  // Lista de conversas: atualiza a cada 5 s.
  useEffect(() => {
    const first = window.setTimeout(() => void loadList(), 0);
    const timer = window.setInterval(() => void loadList(), 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [loadList]);

  // Conversa aberta: atualiza a cada 4 s sem apagar o que está sendo digitado nas anotações.
  useEffect(() => {
    if (!selectedId) return;

    const timer = window.setInterval(() => void loadThread(selectedId, true), 4000);
    return () => window.clearInterval(timer);
  }, [selectedId, loadThread]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [thread?.messages.length]);

  function open(id: string) {
    setSelectedId(id);
    setThread(null);
    setNotes("");
    setNotesState("");
    void loadThread(id, false);
  }

  async function sendReply(event: FormEvent) {
    event.preventDefault();
    const text = reply.trim();
    if (!text || !selectedId || sending) return;

    setSending(true);
    try {
      await adminCall(token, { action: "admin.reply", visitorId: selectedId, text });
      setReply("");
      await Promise.all([loadThread(selectedId, true), loadList()]);
    } catch (caught) {
      handleError(caught);
    } finally {
      setSending(false);
    }
  }

  async function saveNotes() {
    if (!selectedId) return;

    setNotesState("saving");
    try {
      await adminCall(token, { action: "admin.note", visitorId: selectedId, text: notes });
      setNotesState("saved");
    } catch (caught) {
      setNotesState("");
      handleError(caught);
    }
  }

  const totalUnread = conversations.reduce((sum, item) => sum + item.unreadAdmin, 0);

  return (
    <>
      <title>Painel do profissional — Ultrassom Terapêutico</title>

      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
            Painel do profissional
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">
            Olá, {user?.name ?? "profissional"}
          </h1>
          <p className="mt-1 text-slate-600">
            {totalUnread > 0
              ? `${totalUnread} mensagem(ns) nova(s) esperando resposta.`
              : "Nenhuma mensagem nova no momento."}
          </p>
        </Container>
      </header>

      <Container className="py-8">
        {error && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Painel" className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                ["conversas", "Conversas", totalUnread],
                ["assistente", "Assistente", 0],
                ["anotacoes", "Anotações", 0],
              ] as const
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                  view === id ? "bg-brand-700 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
                {count > 0 && (
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${
                      view === id ? "bg-white/25" : "bg-brand-700 text-white"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <Link
            to="/artigos"
            className="rounded-xl border border-brand-600 px-5 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
          >
            Artigos →
          </Link>
        </div>

        {view === "assistente" ? (
          <div
            role="tabpanel"
            aria-label="Assistente de IA"
            className="mx-auto flex h-[min(38rem,calc(100dvh-10rem))] max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
          >
            <ChatPanel className="flex-1" />
          </div>
        ) : view === "anotacoes" ? (
          <div role="tabpanel" aria-label="Anotações">
            <NotesManager />
          </div>
        ) : (
        <div className="grid gap-5 md:grid-cols-[19rem_minmax(0,1fr)]">
          {/* Conversas */}
          <aside
            aria-label="Conversas"
            className={`rounded-2xl border border-slate-200 bg-white shadow-card ${
              selectedId ? "hidden md:block" : ""
            }`}
          >
            <p className="border-b border-slate-200 px-4 py-3 text-sm font-bold uppercase tracking-wide text-slate-600">
              Conversas ({conversations.length})
            </p>
            {conversations.length === 0 ? (
              <p className="p-4 text-sm text-slate-600">
                Ainda não há conversas registradas.
              </p>
            ) : (
              <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
                {conversations.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => open(item.id)}
                      aria-current={selectedId === item.id}
                      className={`block w-full px-4 py-3 text-left hover:bg-brand-50 ${
                        selectedId === item.id ? "bg-brand-50" : ""
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{item.name}</span>
                        {item.unreadAdmin > 0 && (
                          <span className="rounded-full bg-brand-700 px-2 py-0.5 text-xs font-bold text-white">
                            {item.unreadAdmin}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-slate-600">
                        {item.lastText}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">{time(item.lastTs)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {/* Conversa aberta */}
          <section
            aria-label="Conversa selecionada"
            className={`min-h-[24rem] rounded-2xl border border-slate-200 bg-white shadow-card ${
              selectedId ? "" : "hidden md:block"
            }`}
          >
            {!selectedId || !thread ? (
              <p className="p-8 text-center text-slate-600">
                {selectedId ? "Carregando..." : "Selecione uma conversa para responder."}
              </p>
            ) : (
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <div>
                    <p className="font-semibold text-slate-950">{thread.meta.name}</p>
                    <p className="text-xs text-slate-500">
                      Conversa iniciada por visitante do site
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold md:hidden"
                  >
                    ← Conversas
                  </button>
                </div>

                <div
                  ref={listRef}
                  aria-live="polite"
                  className="max-h-[22rem] min-h-[12rem] flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4"
                >
                  {thread.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`max-w-[85%] ${message.from === "admin" ? "ml-auto" : ""}`}
                    >
                      <p className="text-xs font-semibold text-slate-600">
                        {message.from === "admin" ? message.author : thread.meta.name} ·{" "}
                        {time(message.ts)}
                      </p>
                      <p
                        className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                          message.from === "admin"
                            ? "bg-brand-700 text-white"
                            : "bg-white text-slate-900 ring-1 ring-slate-200"
                        }`}
                      >
                        {message.text}
                      </p>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendReply} className="flex items-end gap-2 border-t border-slate-200 p-3">
                  <label htmlFor="admin-reply" className="sr-only">
                    Sua resposta
                  </label>
                  <textarea
                    id="admin-reply"
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    maxLength={1000}
                    rows={2}
                    placeholder="Escreva a resposta..."
                    className="min-w-0 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
                  />
                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                  >
                    {sending ? "..." : "Responder"}
                  </button>
                </form>

                <div className="border-t border-amber-200 bg-amber-50 p-4">
                  <label htmlFor="admin-notes" className="text-sm font-bold text-amber-900">
                    Anotações internas
                    <span className="ml-2 font-normal text-amber-800">
                      (só os profissionais veem)
                    </span>
                  </label>
                  <textarea
                    id="admin-notes"
                    value={notes}
                    onChange={(event) => {
                      setNotes(event.target.value);
                      setNotesState("");
                    }}
                    maxLength={4000}
                    rows={3}
                    placeholder="Ex.: queixa, orientações dadas, retorno combinado..."
                    className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-300/40"
                  />
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void saveNotes()}
                      disabled={notesState === "saving"}
                      className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                    >
                      {notesState === "saving" ? "Salvando..." : "Salvar anotações"}
                    </button>
                    {notesState === "saved" && (
                      <span role="status" className="text-sm font-semibold text-amber-900">
                        ✓ Salvo
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
        )}
      </Container>
    </>
  );
}
