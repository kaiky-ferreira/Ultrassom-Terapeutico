import { createContext } from "react";
import type { NewHighlight, SavedHighlight } from "../../lib/highlights";

export type HighlightsContextValue = {
  /** Destaques da pessoa logada (vazio para visitantes). */
  highlights: SavedHighlight[];
  loading: boolean;
  error: string;
  saving: boolean;
  deletingId: string | null;
  /** Visitantes não podem criar destaques. */
  enabled: boolean;
  save: (selections: NewHighlight[]) => Promise<boolean>;
  remove: (highlightId: string) => Promise<void>;
};

export const HighlightsContext = createContext<HighlightsContextValue | null>(
  null
);
