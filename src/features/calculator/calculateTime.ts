/**
 * Regra didática: tempo (min) = área de tratamento (cm²) ÷ ERA (cm²).
 * Lógica pura, sem React, para poder ser testada e reaproveitada.
 */

/** ERAs de cabeçote mais comuns, em cm². */
export const COMMON_ERAS = [1, 4, 5, 7];

/** Acima desta razão área/ERA a região deve ser dividida em partes menores. */
export const MAX_AREA_TO_ERA = 4;
/** Tempo máximo por área, em minutos. */
export const MAX_MINUTES = 20;

export type TimeResult = {
  /** largura × comprimento, em cm². */
  area: number;
  /** Tempo de aplicação, em minutos. */
  minutes: number;
  /** Quantas vezes a área é maior que a ERA. */
  timesEra: number;
  /** Área maior que 4× a ERA: dividir em sub-regiões. */
  largeArea: boolean;
  /** Tempo acima de 20 minutos. */
  overMaxTime: boolean;
};

export function calculateTime(
  width: number,
  length: number,
  era: number
): TimeResult | null {
  if (!(width > 0) || !(length > 0) || !(era > 0)) return null;

  const area = width * length;
  const minutes = area / era;
  const timesEra = area / era;

  return {
    area,
    minutes,
    timesEra,
    largeArea: timesEra > MAX_AREA_TO_ERA,
    overMaxTime: minutes > MAX_MINUTES,
  };
}

/** Converte texto digitado (aceita vírgula decimal) em número. */
export function parseNumber(value: string) {
  return Number(value.replace(",", "."));
}
