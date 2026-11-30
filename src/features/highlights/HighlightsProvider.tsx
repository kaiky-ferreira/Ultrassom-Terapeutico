import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addHighlights,
  getHighlights,
  removeHighlight,
} from "../../lib/accountStore";
import type { NewHighlight, SavedHighlight } from "../../lib/highlights";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../feedback/useToast";
import {
  HighlightsContext,
  type HighlightsContextValue,
} from "./HighlightsContext";

export default function HighlightsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { notify } = useToast();
  const userId = user?.id;

  const [highlights, setHighlights] = useState<SavedHighlight[]>(() =>
    userId ? getHighlights(userId) : []
  );

  // Recarrega ao trocar de conta ou quando outra aba altera os destaques.
  useEffect(() => {
    if (!userId) return;

    const reload = () => setHighlights(getHighlights(userId));
    reload();
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [userId]);

  const save = useCallback(
    async (selections: NewHighlight[]) => {
      if (!userId) return false;

      try {
        const created = addHighlights(userId, selections);

        if (created.length === 0) {
          notify({ message: "Esses trechos já estão em Meus destaques." });
          return true;
        }

        setHighlights(getHighlights(userId));
        notify({
          tone: "success",
          message:
            created.length === 1
              ? "Trecho salvo em Meus destaques."
              : `${created.length} trechos salvos em Meus destaques.`,
        });
        return true;
      } catch (error) {
        notify({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível salvar o trecho selecionado.",
        });
        return false;
      }
    },
    [userId, notify]
  );

  const remove = useCallback(
    async (highlightId: string) => {
      if (!userId) return;

      try {
        removeHighlight(userId, highlightId);
        setHighlights(getHighlights(userId));
      } catch (error) {
        notify({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível remover o destaque.",
        });
      }
    },
    [userId, notify]
  );

  const value = useMemo<HighlightsContextValue>(
    () => ({
      highlights: userId ? highlights : [],
      loading: false,
      error: "",
      saving: false,
      deletingId: null,
      enabled: Boolean(userId),
      save,
      remove,
    }),
    [userId, highlights, save, remove]
  );

  return (
    <HighlightsContext.Provider value={value}>
      {children}
    </HighlightsContext.Provider>
  );
}
