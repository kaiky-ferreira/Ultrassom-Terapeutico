import { useEffect, useRef, useState } from "react";
import accessibilityImage from "../../assets/acessibilidade.png";
import { usePreferences } from "./usePreferences";

const scaleLabels = {
  normal: "Normal",
  large: "Grande",
  larger: "Maior",
} as const;

export default function AccessibilityWidget() {
  const {
    textScale,
    setTextScale,
    highContrast,
    toggleHighContrast,
    darkMode,
    toggleDarkMode,
  } = usePreferences();
  const [open, setOpen] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !widgetRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function decreaseText() {
    setTextScale(textScale === "larger" ? "large" : "normal");
  }

  function increaseText() {
    setTextScale(textScale === "normal" ? "large" : "larger");
  }

  return (
    <div
      ref={widgetRef}
      className="fixed bottom-5 left-4 z-[70] flex flex-col items-start gap-3"
    >
      {open && (
        <section
          id="accessibility-options"
          aria-labelledby="accessibility-options-title"
          className="w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl"
        >
          <div className="mb-5">
            <h2
              id="accessibility-options-title"
              className="text-lg font-semibold text-slate-950"
            >
              Acessibilidade
            </h2>
            <p className="mt-1 text-sm leading-5 text-slate-700">
              Ajuste a leitura para ficar mais confortável.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-900">
              Tamanho do texto
            </legend>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={decreaseText}
                disabled={textScale === "normal"}
                aria-label="Diminuir tamanho do texto"
                className="rounded-lg border border-slate-400 px-3 py-2 text-base font-semibold text-slate-950 hover:bg-slate-100 disabled:opacity-50"
              >
                A−
              </button>
              <output
                aria-live="polite"
                className="text-sm font-medium text-slate-800"
              >
                {scaleLabels[textScale]}
              </output>
              <button
                type="button"
                onClick={increaseText}
                disabled={textScale === "larger"}
                aria-label="Aumentar tamanho do texto"
                className="rounded-lg border border-slate-400 px-3 py-2 text-base font-semibold text-slate-950 hover:bg-slate-100 disabled:opacity-50"
              >
                A+
              </button>
            </div>
          </fieldset>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-pressed={darkMode}
            className={`mt-4 flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
              darkMode
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-slate-400 bg-white text-slate-950 hover:bg-slate-100"
            }`}
          >
            <span>{darkMode ? "Modo escuro: ligado" : "Ativar modo escuro"}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5 shrink-0"
            >
              {darkMode ? (
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </>
              )}
            </svg>
          </button>

          <button
            type="button"
            onClick={toggleHighContrast}
            aria-pressed={highContrast}
            className={`mt-4 w-full rounded-lg border px-3 py-2 text-sm font-semibold transition ${
              highContrast
                ? "border-slate-950 bg-slate-950 text-white"
                : "border-slate-400 bg-white text-slate-950 hover:bg-slate-100"
            }`}
          >
            {highContrast ? "Contraste alto: ligado" : "Ativar alto contraste"}
          </button>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={
          open
            ? "Fechar opções de acessibilidade"
            : "Abrir opções de acessibilidade"
        }
        aria-expanded={open}
        aria-controls="accessibility-options"
        title="Opções de acessibilidade"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-brand-700 bg-white shadow-lg transition hover:bg-brand-50 focus-visible:outline-offset-4"
      >
        <img
          src={accessibilityImage}
          alt=""
          aria-hidden="true"
          className="h-9 w-9 object-contain"
        />
      </button>
    </div>
  );
}
