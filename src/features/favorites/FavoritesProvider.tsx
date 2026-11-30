import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addFavorite,
  getFavorites,
  removeFavorite,
} from "../../lib/accountStore";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../feedback/useToast";
import { FavoritesContext, type FavoritesContextValue } from "./FavoritesContext";

export default function FavoritesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { notify } = useToast();
  const userId = user?.id;

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    userId ? getFavorites(userId) : []
  );

  // Recarrega ao trocar de conta ou quando outra aba altera os favoritos.
  useEffect(() => {
    if (!userId) return;

    const reload = () => setFavoriteIds(getFavorites(userId));
    reload();
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [userId]);

  const toggle = useCallback(
    async (topicId: string) => {
      if (!userId) return;

      try {
        if (favoriteIds.includes(topicId)) {
          removeFavorite(userId, topicId);
        } else {
          addFavorite(userId, topicId);
        }
        setFavoriteIds(getFavorites(userId));
      } catch (error) {
        notify({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível atualizar o favorito.",
        });
      }
    },
    [userId, favoriteIds, notify]
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({
      // Sem conta não há favoritos para mostrar.
      favoriteIds: userId ? favoriteIds : [],
      loading: false,
      error: "",
      busyId: null,
      isFavorite: (topicId) => Boolean(userId) && favoriteIds.includes(topicId),
      toggle,
    }),
    [userId, favoriteIds, toggle]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}
