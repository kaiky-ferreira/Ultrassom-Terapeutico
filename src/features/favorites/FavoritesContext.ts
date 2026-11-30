import { createContext } from "react";

export type FavoritesContextValue = {
  /** Ids dos artigos favoritados pela pessoa logada. */
  favoriteIds: string[];
  loading: boolean;
  error: string;
  /** Id do artigo cujo favorito está sendo alterado agora (se houver). */
  busyId: string | null;
  isFavorite: (topicId: string) => boolean;
  toggle: (topicId: string) => Promise<void>;
};

export const FavoritesContext = createContext<FavoritesContextValue | null>(
  null
);
