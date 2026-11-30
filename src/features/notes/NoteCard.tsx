import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import type { Note } from "../../lib/accountStore";
import { findTopic } from "../articles/utils";

type NoteCardProps = {
  note: Note;
  onSave: (id: string, patch: Pick<Note, "title" | "body">) => void;
  onDelete: (id: string) => void;
  /** Mostra o artigo ao qual a anotação pertence, com link. */
  showTopic?: boolean;
};

/** Anotação editável: salva sozinha 0,7 s depois de parar de digitar. */
export default function NoteCard({
  note,
  onSave,
  onDelete,
  showTopic = false,
}: NoteCardProps) {
  const id = useId();
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [saved, setSaved] = useState(false);
  const topic = findTopic(note.topicId ?? undefined);

  useEffect(() => {
    if (title === note.title && body === note.body) return;

    const timer = window.setTimeout(() => {
      onSave(note.id, { title, body });
      setSaved(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [title, body, note.title, note.body, note.id, onSave]);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      {showTopic && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
          {topic ? (
            <Link to={`/estudos/${topic.id}`} className="hover:underline">
              {topic.label}
            </Link>
          ) : (
            "Anotação livre"
          )}
        </p>
      )}

      <label htmlFor={`${id}-title`} className="sr-only">
        Título da anotação
      </label>
      <input
        id={`${id}-title`}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          setSaved(false);
        }}
        maxLength={120}
        placeholder="Título"
        className="w-full rounded-lg border border-transparent px-2 py-1 font-display text-lg font-semibold text-slate-950 outline-none hover:border-slate-200 focus:border-brand-600"
      />

      <label htmlFor={`${id}-body`} className="sr-only">
        Texto da anotação
      </label>
      <textarea
        id={`${id}-body`}
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          setSaved(false);
        }}
        rows={4}
        maxLength={5000}
        placeholder="Escreva sua anotação..."
        className="mt-1 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
      />

      <div className="mt-2 flex items-center justify-between text-xs">
        <span role="status" className="font-semibold text-brand-800">
          {saved ? "✓ Salvo" : ""}
        </span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Excluir esta anotação?")) onDelete(note.id);
          }}
          className="rounded-lg px-2 py-1 font-semibold text-red-800 hover:bg-red-50"
        >
          Excluir
        </button>
      </div>
    </article>
  );
}
