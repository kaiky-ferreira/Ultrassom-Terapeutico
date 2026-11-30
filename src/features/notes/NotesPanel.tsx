import NoteCard from "./NoteCard";
import { useNotes } from "./useNotes";

/** Anotações de um artigo (usado na área de estudos). */
export default function NotesPanel({ topicId }: { topicId: string }) {
  const { notes, create, update, remove } = useNotes();
  const own = notes.filter((note) => note.topicId === topicId);

  return (
    <div className="space-y-3 p-4">
      <button
        type="button"
        onClick={() => create(topicId)}
        className="w-full rounded-xl border border-dashed border-brand-400 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-800 hover:bg-brand-100"
      >
        + Nova anotação sobre este artigo
      </button>

      {own.length === 0 ? (
        <p className="text-sm leading-6 text-slate-600">
          Ainda não há anotações deste artigo. Elas ficam salvas neste navegador
          e aparecem também em <strong>Anotações</strong>.
        </p>
      ) : (
        own.map((note) => (
          <NoteCard key={note.id} note={note} onSave={update} onDelete={remove} />
        ))
      )}
    </div>
  );
}
