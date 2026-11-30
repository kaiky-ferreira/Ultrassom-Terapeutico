import { useId, useState, type ReactNode } from "react";
import {
  calculateTime,
  COMMON_ERAS,
  MAX_AREA_TO_ERA,
  MAX_MINUTES,
  parseNumber,
} from "./calculateTime";

const inputClass =
  "mt-1.5 h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-xl text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15";

function Warning({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="mt-3 flex gap-2 rounded-xl bg-red-50 p-3 text-sm font-semibold leading-6 text-red-800"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 h-5 w-5 shrink-0"
      >
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

const format = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Calculadora didática: tempo = área de tratamento ÷ ERA do cabeçote. */
export default function TimeCalculator() {
  const ids = { width: useId(), length: useId(), era: useId() };
  const [width, setWidth] = useState("");
  const [length, setLength] = useState("");
  const [era, setEra] = useState("5");

  const result = calculateTime(
    parseNumber(width),
    parseNumber(length),
    parseNumber(era)
  );

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={ids.width} className="font-semibold text-slate-900">
            Largura (cm)
          </label>
          <input
            id={ids.width}
            inputMode="decimal"
            value={width}
            onChange={(event) => setWidth(event.target.value)}
            placeholder="ex.: 4"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={ids.length} className="font-semibold text-slate-900">
            Comprimento (cm)
          </label>
          <input
            id={ids.length}
            inputMode="decimal"
            value={length}
            onChange={(event) => setLength(event.target.value)}
            placeholder="ex.: 5"
            className={inputClass}
          />
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="font-semibold text-slate-900">
          ERA do cabeçote (cm²)
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {COMMON_ERAS.map((value) => {
            const selected = parseNumber(era) === value;

            return (
              <button
                key={value}
                type="button"
                onClick={() => setEra(String(value))}
                aria-pressed={selected}
                className={`h-14 min-w-16 rounded-xl border px-4 text-xl font-bold transition ${
                  selected
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-slate-300 bg-white text-slate-800 hover:border-brand-400 hover:bg-brand-50"
                }`}
              >
                {value}
              </button>
            );
          })}
          <input
            id={ids.era}
            inputMode="decimal"
            value={era}
            onChange={(event) => setEra(event.target.value)}
            aria-label="Outra ERA, em cm²"
            className="h-14 w-28 rounded-xl border border-slate-300 bg-white px-3 text-xl text-slate-950 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          />
        </div>
      </fieldset>

      <div
        aria-live="polite"
        className="mt-6 rounded-2xl bg-brand-50 p-5 ring-1 ring-brand-100"
      >
        {result ? (
          <>
            <p className="text-slate-700">
              Área: <strong className="text-slate-950">{format(result.area)} cm²</strong>{" "}
              ({format(result.timesEra)}× a ERA)
            </p>
            <p className="mt-1 font-display text-4xl font-semibold text-brand-800">
              {format(result.minutes)} minutos
            </p>
            {result.largeArea && (
              <Warning>
                A área é maior que {MAX_AREA_TO_ERA} vezes a ERA. Divida em
                sub-regiões menores.
              </Warning>
            )}
            {result.overMaxTime && (
              <Warning>
                O resultado ultrapassa {MAX_MINUTES} minutos, um dos limites de
                referência citados no material. Confirme a duração adequada no
                protocolo clínico e no manual do equipamento.
              </Warning>
            )}
          </>
        ) : (
          <p className="text-slate-600">
            Preencha largura, comprimento e ERA para ver o tempo.
          </p>
        )}
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        O material cita movimento lento e constante (2 a 4 cm/s). Siga a técnica
        recomendada pelo protocolo e pelo manual do equipamento.
      </p>
    </div>
  );
}
