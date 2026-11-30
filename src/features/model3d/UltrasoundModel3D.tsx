import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  createClinicScene,
  type SceneController,
  type ViewName,
} from "./createClinicScene";
import {
  describeState,
  formatIntensity,
  formatTime,
  type ButtonId,
  type DeviceState,
} from "./deviceState";
import { useUltrasoundDevice } from "./useUltrasoundDevice";

type UltrasoundModel3DProps = {
  /** Chamado se o navegador não conseguir criar o contexto WebGL. */
  onUnavailable: () => void;
};

const views: { id: ViewName; label: string }[] = [
  { id: "clinica", label: "Clínica" },
  { id: "aparelho", label: "Aparelho" },
  { id: "transdutor", label: "Transdutor" },
];

function ControlButton({
  pressed,
  disabled,
  onClick,
  tone = "default",
  children,
  label,
}: {
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  tone?: "default" | "power" | "start";
  children: ReactNode;
  label?: string;
}) {
  const active =
    tone === "power"
      ? "border-red-600 bg-red-600 text-white"
      : tone === "start"
        ? "border-emerald-700 bg-emerald-700 text-white"
        : "border-brand-700 bg-brand-700 text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      className={`rounded-lg border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
        pressed
          ? active
          : "border-slate-300 bg-white text-slate-800 hover:border-brand-400 hover:bg-brand-50"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0">
      <p className="mb-1.5 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-slate-500">
        {title}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function ControlPanel({
  state,
  press,
}: {
  state: DeviceState;
  press: (id: ButtonId) => void;
}) {
  const off = !state.power;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-lg font-semibold text-slate-950">
          Painel do aparelho
        </p>
        <div className="flex gap-2">
          <ControlButton
            tone="power"
            pressed={state.power}
            onClick={() => press("power")}
          >
            {state.power ? "Ligado" : "Ligar"}
          </ControlButton>
          <ControlButton
            tone="start"
            pressed={state.running}
            disabled={off}
            onClick={() => press("start")}
          >
            {state.running ? "Parar" : "Iniciar"}
          </ControlButton>
        </div>
      </div>

      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Group title="Frequência">
          <ControlButton pressed={state.frequency === 1} disabled={off} onClick={() => press("f1")}>
            1 MHz
          </ControlButton>
          <ControlButton pressed={state.frequency === 3} disabled={off} onClick={() => press("f3")}>
            3 MHz
          </ControlButton>
        </Group>

        <Group title="Modo de emissão">
          <ControlButton pressed={state.mode === "continuous"} disabled={off} onClick={() => press("cont")}>
            Contínuo
          </ControlButton>
          <ControlButton pressed={state.mode === "pulsed"} disabled={off} onClick={() => press("puls")}>
            Pulsado
          </ControlButton>
          <ControlButton
            disabled={off || state.mode !== "pulsed"}
            onClick={() => press("duty")}
            label={`Ciclo de trabalho: ${state.duty}%. Tocar para alterar.`}
          >
            Ciclo {state.duty}%
          </ControlButton>
        </Group>

        <Group title="Intensidade">
          <ControlButton disabled={off} onClick={() => press("intDown")} label="Diminuir intensidade">
            −
          </ControlButton>
          <output className="min-w-[5.5rem] text-center font-mono text-sm font-semibold text-slate-900">
            {formatIntensity(state.intensityTenths)} W/cm²
          </output>
          <ControlButton disabled={off} onClick={() => press("intUp")} label="Aumentar intensidade">
            +
          </ControlButton>
        </Group>

        <Group title="Tempo">
          <ControlButton disabled={off} onClick={() => press("timeDown")} label="Diminuir tempo">
            −
          </ControlButton>
          <output className="min-w-[4rem] text-center font-mono text-sm font-semibold text-slate-900">
            {formatTime(state.remaining)}
          </output>
          <ControlButton disabled={off} onClick={() => press("timeUp")} label="Aumentar tempo">
            +
          </ControlButton>
        </Group>

        <Group title="Acoplamento">
          <ControlButton pressed={state.gel} disabled={off} onClick={() => press("gel")}>
            Gel de acoplamento
          </ControlButton>
        </Group>
      </div>

      <p
        aria-live="polite"
        className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm leading-6 text-slate-800"
      >
        {describeState(state)}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        Simulação didática: não indica dose, parâmetros ou protocolo clínico.
      </p>
    </div>
  );
}

export default function UltrasoundModel3D({
  onUnavailable,
}: UltrasoundModel3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const { state, dispatch } = useUltrasoundDevice();
  const [view, setView] = useState<ViewName>("clinica");

  // A cena nasce uma vez; o estado do aparelho chega por `setDevice`.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let controller: SceneController;
    try {
      controller = createClinicScene(canvas, {
        reducedMotion,
        onPress: (id) => dispatch(id),
      });
    } catch {
      onUnavailable();
      return;
    }
    controllerRef.current = controller;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      controller.resize(width, height);
    });
    resizeObserver.observe(canvas);

    // Só anima enquanto o modelo está visível na tela e a aba está ativa.
    let onScreen = false;
    const syncActive = () => controller.setActive(onScreen && !document.hidden);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncActive();
    });
    intersectionObserver.observe(canvas);
    document.addEventListener("visibilitychange", syncActive);

    // A rolagem da página gira e aproxima a câmera.
    const handleScroll = () =>
      controller.setScroll(Math.min(1, window.scrollY / 700));
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    // O mouse desloca levemente a câmera.
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      controller.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1
      );
    };
    window.addEventListener("pointermove", handlePointerMove);

    return () => {
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", syncActive);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pointermove", handlePointerMove);
      controller.dispose();
      controllerRef.current = null;
    };
  }, [dispatch, onUnavailable]);

  useEffect(() => {
    controllerRef.current?.setDevice(state);
  }, [state]);

  useEffect(() => {
    controllerRef.current?.setView(view);
  }, [view]);

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3.3] w-full overflow-hidden rounded-3xl border-4 border-white bg-slate-200 shadow-card-hover">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Cena 3D interativa de uma clínica de fisioterapia: paciente deitada na maca recebendo ultrassom terapêutico no joelho, ao lado do aparelho com painel de botões. Arraste para girar a câmera; clique nos botões do painel para operar o aparelho."
          className="absolute inset-0 h-full w-full touch-pan-y"
        />

        <div
          role="group"
          aria-label="Ponto de vista da câmera"
          className="absolute left-3 top-3 inline-flex rounded-full border border-slate-200 bg-white/90 p-1 shadow-sm backdrop-blur"
        >
          {views.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={view === item.id}
              onClick={() => setView(item.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                view === item.id
                  ? "bg-brand-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm backdrop-blur sm:block">
          Arraste para girar · clique nos botões do aparelho
        </p>
      </div>

      <ControlPanel state={state} press={dispatch} />
    </div>
  );
}
