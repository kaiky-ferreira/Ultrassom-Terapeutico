import { useCallback, useEffect, useState } from "react";
import {
  deleteNote,
  getNotes,
  saveNote,
  type Note,
} from "../../lib/accountStore";
import { useAuth } from "../auth/useAuth";

/** Mais recentes primeiro, em ordem estável (não pula de lugar enquanto se digita). */
const load = (userId: string | undefined) =>
  userId
    ? getNotes(userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

/** Anotações da pessoa logada, salvas neste navegador. */
export function useNotes() {
  const { user } = useAuth();
  const userId = user?.id;
  const [notes, setNotes] = useState<Note[]>(() => load(userId));

  // Recarrega ao trocar de conta ou quando outra aba altera as anotações.
  useEffect(() => {
    const reload = () => setNotes(load(userId));
    reload();
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [userId]);

  const create = useCallback(
    (topicId: string | null) => {
      if (!userId) return;
      saveNote(userId, { topicId, title: "", body: "" });
      setNotes(load(userId));
    },
    [userId]
  );

  const update = useCallback(
    (id: string, patch: Pick<Note, "title" | "body">) => {
      if (!userId) return;
      const current = getNotes(userId).find((note) => note.id === id);
      if (!current) return;
      saveNote(userId, { id, topicId: current.topicId, ...patch });
      setNotes(load(userId));
    },
    [userId]
  );

  const remove = useCallback(
    (id: string) => {
      if (!userId) return;
      deleteNote(userId, id);
      setNotes(load(userId));
    },
    [userId]
  );

  return { notes, create, update, remove };
}
