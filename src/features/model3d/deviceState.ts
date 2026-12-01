

export type Frequency = 1 | 3;
export type Mode = "continuous" | "pulsed";
export type Duty = 10 | 20 | 50;

export type DeviceState = {
  power: boolean;
  frequency: Frequency;
  mode: Mode;

  duty: Duty;

  intensityTenths: number;
  minutes: number;

  remaining: number;
  running: boolean;

  gel: boolean;
};


export type ButtonId =
  | "power"
  | "f1"
  | "f3"
  | "cont"
  | "puls"
  | "duty"
  | "timeUp"
  | "timeDown"
  | "intDown"
  | "intUp"
  | "gel"
  | "start";

export type DeviceAction = ButtonId | "tick";

export const MIN_INTENSITY = 1;
export const MAX_INTENSITY = 30;
export const MIN_MINUTES = 1;
export const MAX_MINUTES = 20;

export const initialDeviceState: DeviceState = {
  power: true,
  frequency: 1,
  mode: "continuous",
  duty: 20,
  intensityTenths: 10,
  minutes: 5,
  remaining: 5 * 60,
  running: true,
  gel: true,
};

export function deviceReducer(
  state: DeviceState,
  action: DeviceAction
): DeviceState {
  if (action === "tick") {
    if (!state.running) return state;

    const remaining = state.remaining - 1;
    return remaining <= 0
      ? { ...state, running: false, remaining: state.minutes * 60 }
      : { ...state, remaining };
  }

  if (action === "power") {
    return state.power
      ? { ...state, power: false, running: false }
      : { ...state, power: true, remaining: state.minutes * 60 };
  }


  if (!state.power) return state;

  switch (action) {
    case "f1":
      return { ...state, frequency: 1 };
    case "f3":
      return { ...state, frequency: 3 };
    case "cont":
      return { ...state, mode: "continuous" };
    case "puls":
      return { ...state, mode: "pulsed" };
    case "duty": {
      if (state.mode !== "pulsed") return state;
      const duty: Duty = state.duty === 10 ? 20 : state.duty === 20 ? 50 : 10;
      return { ...state, duty };
    }
    case "intUp":
      return {
        ...state,
        intensityTenths: Math.min(MAX_INTENSITY, state.intensityTenths + 1),
      };
    case "intDown":
      return {
        ...state,
        intensityTenths: Math.max(MIN_INTENSITY, state.intensityTenths - 1),
      };
    case "timeUp": {
      const minutes = Math.min(MAX_MINUTES, state.minutes + 1);
      return { ...state, minutes, remaining: minutes * 60 };
    }
    case "timeDown": {
      const minutes = Math.max(MIN_MINUTES, state.minutes - 1);
      return { ...state, minutes, remaining: minutes * 60 };
    }
    case "gel":
      return { ...state, gel: !state.gel };
    case "start":
      return state.running
        ? { ...state, running: false }
        : {
            ...state,
            running: true,
            remaining: state.remaining > 0 ? state.remaining : state.minutes * 60,
          };
  }
}

export function isEmitting(state: DeviceState) {
  return state.power && state.running;
}

export function formatIntensity(tenths: number) {
  return (tenths / 10).toFixed(1).replace(".", ",");
}

export function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}


export function averageIntensity(state: DeviceState) {
  const factor = state.mode === "pulsed" ? state.duty / 100 : 1;
  return (state.intensityTenths / 10) * factor;
}


export function describeState(state: DeviceState): string {
  if (!state.power) return "Aparelho desligado. Toque em Liga para começar.";

  if (!state.running) {
    return "Pronto. Confira o gel de acoplamento e toque em Iniciar.";
  }

  if (!state.gel) {
    return "Sem gel: a camada de ar entre o cabeçote e a pele reflete a onda e quase nada chega ao tecido.";
  }

  if (state.mode === "pulsed") {
    return `Pulsado a ${state.duty}%: a emissão alterna com pausas, e a intensidade média no tempo é ${formatIntensity(
      Math.round(averageIntensity(state) * 10)
    )} W/cm². As pausas não tornam a aplicação automaticamente atérmica.`;
  }

  return state.frequency === 1
    ? "1 MHz: absorção menor, costuma ser escolhido para alvos mais profundos."
    : "3 MHz: absorção maior, a energia fica concentrada mais perto da superfície.";
}
