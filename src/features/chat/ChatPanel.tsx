import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import ArticleFull from "./ArticleFull";
import { findLocalAnswer, type Passage } from "./localAnswer";

type Source = "articles" | "external" | "none";

type Message = {
  role: "user" | "assistant";
  content: string;
  source?: Source;
  articleId?: string;
  passages?: Passage[];
  webSources?: { title: string; url: string }[];
};

const SUGGESTIONS = [
  { title: "Comparar os modos", prompt: "Qual a diferença entre ultrassom pulsado e contínuo?" },
  { title: "Entender a frequência", prompt: "Qual a diferença entre 1 MHz e 3 MHz?" },
  { title: "Revisar parâmetros", prompt: "O que são ERA e ciclo de trabalho?" },
  { title: "Ver o papel do gel", prompt: "Para que serve o gel no ultrassom terapêutico?" },
];

const MAX_CHARS = 500;
const HISTORY_SENT = 6;

function SourceLabel({ source }: { source: Source }) {
  const label = source === "articles"
    ? "Dos resumos do site"
    : source === "external"
      ? "Resposta externa"
      : "Busca local";

  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${source === "articles" ? "bg-emerald-500" : source === "external" ? "bg-amber-500" : "bg-slate-400"}`} />
    {label}
  </span>;
}

function AssistantMark({ large = false }: { large?: boolean }) {
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-800 ${large ? "h-12 w-12" : "mt-0.5 h-8 w-8 rounded-full"}`}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
      <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
    </svg>
  </span>;
}

export default function ChatPanel({ className = "" }: { className?: string }) {
  const inputId = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  function localReply(question: string, prefix = ""): Message {
    const answer = findLocalAnswer(question);
    return answer
      ? {
          role: "assistant",
          content: `${prefix}Encontrei informações relacionadas nos resumos do site.`,
          source: "articles",
          articleId: answer.passages[0].topicId,
          passages: answer.passages,
        }
      : {
          role: "assistant",
          content: `${prefix}Não encontrei uma resposta para isso agora. Tente reformular a pergunta ou buscar por termos como frequência, intensidade, ERA ou contraindicações.`,
          source: "none",
        };
  }

  async function send(text: string) {
    const content = text.trim().slice(0, MAX_CHARS);
    if (!content || loading) return;

    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setLoading(true);

    let reply: Message;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: next.slice(-HISTORY_SENT).map(({ role, content: text }) => ({ role, content: text })),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        reply?: string;
        source?: "articles" | "external";
        articleId?: string;
        webSources?: { title: string; url: string }[];
      } | null;

      reply = response.ok && data?.reply
        ? {
            role: "assistant",
            content: data.reply,
            source: data.source === "articles" ? "articles" : "external",
            articleId: data.articleId,
            webSources: Array.isArray(data.webSources) ? data.webSources : [],
          }
        : localReply(content, response.status === 429 ? "O limite diário da IA acabou. " : "");
    } catch {
      reply = localReply(content);
    }

    setMessages([...next, reply]);
    setLoading(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function renderAssistant(message: Message) {
    const externalSources = message.webSources ?? [];
    return <div className="flex max-w-3xl gap-3 sm:gap-4">
      <AssistantMark />
      <div className="min-w-0 flex-1 pt-1">
        <SourceLabel source={message.source ?? "none"} />
        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-800 sm:text-base">{message.content}</p>

        {message.passages?.map((passage) => (
          <blockquote key={`${passage.href}-${passage.text.slice(0, 20)}`} className="mt-3 rounded-xl border-l-2 border-brand-400 bg-brand-50/70 px-4 py-3 text-sm leading-6 text-slate-700">
            <p className="font-semibold text-slate-900">{passage.heading}</p>
            <p className="mt-1">{passage.text}</p>
          </blockquote>
        ))}

        {message.articleId && <ArticleFull topicId={message.articleId} />}

        {externalSources.length > 0 && <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fontes consultadas</p>
          <ul className="mt-2 space-y-2 text-sm">
            {externalSources.map((source) => <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer noopener" className="text-brand-800 underline underline-offset-2">{source.title}</a>
            </li>)}
          </ul>
        </div>}

        {message.source === "external" && <p className="mt-3 text-xs leading-5 text-slate-500">Resposta fora dos resumos do site. Confira informações clínicas com um profissional.</p>}
      </div>
    </div>;
  }

  return <div className={`flex min-h-0 flex-col bg-white ${className}`}>
    <div ref={listRef} aria-live="polite" className="flex-1 overflow-y-auto px-4 py-6 sm:px-7 sm:py-8">
      {messages.length === 0 ? <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center pb-4">
        <AssistantMark large />
        <h2 className="mt-5 text-center text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Como posso ajudar?</h2>
        <p className="mt-2 text-center text-sm text-slate-600 sm:text-base">Pergunte sobre ultrassom terapêutico.</p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((suggestion) => <button key={suggestion.title} type="button" onClick={() => void send(suggestion.prompt)} className="group rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/50">
            <span className="block text-sm font-semibold text-slate-800 group-hover:text-brand-900">{suggestion.title}</span>
            <span className="mt-1 block text-sm leading-5 text-slate-500">{suggestion.prompt}</span>
          </button>)}
        </div>
      </div> : <div className="mx-auto max-w-3xl space-y-7">
        {messages.map((message, index) => message.role === "user" ? <div key={index} className="ml-auto w-fit max-w-[88%] rounded-3xl bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-900 sm:px-5 sm:text-base">{message.content}</div> : <div key={index}>{renderAssistant(message)}</div>)}
        {loading && <div className="flex items-center gap-3 text-sm text-slate-500"><AssistantMark /><span className="animate-pulse">Pensando...</span></div>}
      </div>}
    </div>

    <form onSubmit={handleSubmit} className="border-t border-slate-100 bg-white px-4 pb-4 pt-3 sm:px-6 sm:pb-5">
      <label htmlFor={inputId} className="sr-only">Sua pergunta</label>
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-3xl border border-slate-300 bg-white p-2 shadow-sm transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-600/10">
        <textarea id={inputId} ref={inputRef} value={input} onChange={(event) => {
          setInput(event.target.value);
          event.currentTarget.style.height = "auto";
          event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 144)}px`;
        }} onKeyDown={handleKeyDown} maxLength={MAX_CHARS} rows={1} placeholder="Pergunte qualquer coisa sobre o tema..." className="max-h-36 min-h-11 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400 sm:text-base" />
        <button type="submit" disabled={loading || !input.trim()} aria-label="Enviar pergunta" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white transition hover:bg-brand-800 disabled:bg-slate-200 disabled:text-slate-400">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M12 19V5m-7 7 7-7 7 7" /></svg>
        </button>
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-slate-500">Conteúdo educativo; não substitui avaliação profissional.</p>
    </form>
  </div>;
}
