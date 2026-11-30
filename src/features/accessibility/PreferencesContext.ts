import { createContext } from "react";

export type TextScale = "normal" | "large" | "larger";

export type PreferencesContextValue = {
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  /** Modo escuro (segue o sistema até a pessoa escolher). */
  darkMode: boolean;
  toggleDarkMode: () => void;
};

export const PreferencesContext =
  createContext<PreferencesContextValue | null>(null);
