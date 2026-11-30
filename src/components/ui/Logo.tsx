type LogoProps = {
  /** Texto claro, para fundos escuros. */
  light?: boolean;
};

/** Marca do site: ondas sonoras saindo de um transdutor. */
export default function Logo({ light = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? "bg-white/15 text-white" : "bg-brand-700 text-white"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="h-5 w-5"
        >
          <path d="M5 12h.01" />
          <path d="M9.5 8.5a5 5 0 0 1 0 7" />
          <path d="M13.5 5.5a9 9 0 0 1 0 13" />
          <path d="M17.5 2.8a13 13 0 0 1 0 18.4" opacity="0.55" />
        </svg>
      </span>
      <span
        className={`whitespace-nowrap font-display text-lg font-semibold leading-none tracking-tight ${
          light ? "text-white" : "text-slate-950"
        }`}
      >
        Ultrassom
        <span className={light ? "text-brand-200" : "text-brand-700"}>
          {" "}
          Terapêutico
        </span>
      </span>
    </span>
  );
}
