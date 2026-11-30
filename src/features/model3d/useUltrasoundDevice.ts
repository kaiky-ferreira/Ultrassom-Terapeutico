import { useEffect, useReducer } from "react";
import {
  deviceReducer,
  initialDeviceState,
  isEmitting,
} from "./deviceState";

/** Estado do aparelho simulado + contagem regressiva do temporizador. */
export function useUltrasoundDevice() {
  const [state, dispatch] = useReducer(deviceReducer, initialDeviceState);
  const emitting = isEmitting(state);

  useEffect(() => {
    if (!emitting) return;

    const timer = window.setInterval(() => dispatch("tick"), 1000);
    return () => window.clearInterval(timer);
  }, [emitting]);

  return { state, dispatch };
}
