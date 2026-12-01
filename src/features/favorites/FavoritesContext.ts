import { createContext } from "react";

export type FavoritesContextValue = {

  favoriteIds: string[];
  loading: boolean;
  error: string;

  busyId: string | null;
  isFavorite: (topicId: string) => boolean;
  toggle: (topicId: string) => Promise<void>;
};

export const FavoritesContext = createContext<FavoritesContextValue | null>(
  null
);
