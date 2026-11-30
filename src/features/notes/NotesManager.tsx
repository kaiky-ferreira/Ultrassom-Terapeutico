import { useState } from "react";
import { topics } from "../../data/topics";
import { normalizeText } from "../articles/utils";
import NoteCard from "./NoteCard";
import { useNotes } from "./useNotes";

/** Busca, filtro por artigo e lista das anotações da pessoa (página e painel). */
export default function NotesManager() {
  const { notes, create, update, remove } = useNotes();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("todos");

  const search = normalizeText(query.trim());
  const visible = notes.filter((note) => {
    if (filter === "livres" && note.topicId !== null) return false;
    if (filter !== "todos" && filter !== "livres" && note.topicId !== filter) return false;
    return !search || normalizeText(`${note.title} ${note.body}`).includes(search);
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="notes-search" className="mb-1 block text-sm font-semibold text-slate-700">
            Buscar nas anotações
          </label>
          <input
            id="notes-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Digite uma palavra..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          />
        </div>

        <div>
          <label htmlFor="notes-filter" className="mb-1 block text-sm font-semibold text-slate-700">
            Artigo
          </label>
          <select
            id="notes-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-brand-600"
          >
            <option value="todos">Todos</option>
            <option value="livres">Anotações livres</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => create(filter !== "todos" && filter !== "livres" ? filter : null)}
          className="rounded-xl bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
        >
          + Nova anotação
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="mx-auto max-w-md leading-7 text-slate-700">
            {notes.length === 0
              ? "Você ainda não tem anotações. Crie a primeira no botão acima."
              : "Nenhuma anotação encontrada com esse filtro."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visible.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onSave={update}
              onDelete={remove}
              showTopic
            />
          ))}
        </div>
      )}
    </>
  );
}
