import { useContext } from "react";
import { HighlightsContext } from "./HighlightsContext";

export function useHighlights() {
  const context = useContext(HighlightsContext);

  if (!context) {
    throw new Error("useHighlights deve ser usado dentro de <HighlightsProvider>.");
  }

  return context;
}
