import { createContext } from "react";

export type TextScale = "normal" | "large" | "larger";

export type PreferencesContextValue = {
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;

  darkMode: boolean;
  toggleDarkMode: () => void;
};

export const PreferencesContext =
  createContext<PreferencesContextValue | null>(null);
