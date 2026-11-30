import { useState } from "react";

type RecoveryCodePanelProps = {
  code: string;
  title: string;
  onContinue: () => void;
};

/** Mostra o código de recuperação uma única vez, para a pessoa guardá-lo. */
export default function RecoveryCodePanel({
  code,
  title,
  onContinue,
}: RecoveryCodePanelProps) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-2xl font-bold text-emerald-700">
          {title}
        </h1>
        <p className="mb-5 text-center text-base leading-7 text-slate-700">
          Guarde este código de recuperação. Ele é a <strong>única forma</strong>{" "}
          de criar uma nova senha se você esquecer a atual, e não será mostrado
          de novo.
        </p>

        <p
          aria-label={`Código de recuperação: ${code.split("").join(" ")}`}
          className="select-all rounded-xl bg-slate-950 px-4 py-4 text-center font-mono text-2xl font-bold tracking-widest text-emerald-300"
        >
          {code}
        </p>

        <button
          type="button"
          onClick={() => void copy()}
          className="mt-3 w-full rounded-lg border border-slate-300 py-2.5 font-semibold text-slate-800 hover:bg-slate-50"
        >
          {copied ? "Copiado!" : "Copiar código"}
        </button>

        <label className="mt-5 flex items-start gap-3 text-base text-slate-800">
          <input
            type="checkbox"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
            className="mt-1 h-5 w-5 accent-emerald-700"
          />
          Já guardei o código em um lugar seguro.
        </label>

        <button
          type="button"
          onClick={onContinue}
          disabled={!saved}
          className="mt-5 w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          Continuar
        </button>
      </div>
    </div>
  );
}
