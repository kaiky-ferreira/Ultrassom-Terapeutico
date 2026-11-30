import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  PreferencesContext,
  type PreferencesContextValue,
  type TextScale,
} from "./PreferencesContext";

// Mesmas chaves usadas antes da reformulação: preferências já salvas continuam valendo.
const TEXT_SCALE_KEY = "ultrassom_text_scale";
const HIGH_CONTRAST_KEY = "ultrassom_high_contrast";
const DARK_MODE_KEY = "ultrassom_dark_mode";

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Navegação privada ou armazenamento bloqueado: a preferência vale só nesta visita.
  }
}

export default function PreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [textScale, setTextScale] = useState<TextScale>(() => {
    const stored = readStorage(TEXT_SCALE_KEY);
    return stored === "large" || stored === "larger" ? stored : "normal";
  });
  const [highContrast, setHighContrast] = useState(
    () => readStorage(HIGH_CONTRAST_KEY) === "true"
  );
  // Sem escolha salva, segue o tema do sistema operacional.
  const [darkMode, setDarkMode] = useState(() => {
    const stored = readStorage(DARK_MODE_KEY);
    return stored === null
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : stored === "true";
  });

  // As preferências ficam no <html> para valer em toda a página, inclusive avisos e menus.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = textScale;
    root.classList.toggle("high-contrast", highContrast);
    root.classList.toggle("dark", darkMode);
    writeStorage(TEXT_SCALE_KEY, textScale);
    writeStorage(HIGH_CONTRAST_KEY, String(highContrast));
  }, [textScale, highContrast, darkMode]);

  // Só grava a escolha quando a pessoa mexe no botão (antes disso, vale o tema do sistema).
  const toggleDarkMode = useCallback(() => {
    setDarkMode((current) => {
      writeStorage(DARK_MODE_KEY, String(!current));
      return !current;
    });
  }, []);

  const toggleHighContrast = useCallback(
    () => setHighContrast((current) => !current),
    []
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      textScale,
      setTextScale,
      highContrast,
      toggleHighContrast,
      darkMode,
      toggleDarkMode,
    }),
    [textScale, highContrast, toggleHighContrast, darkMode, toggleDarkMode]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}
