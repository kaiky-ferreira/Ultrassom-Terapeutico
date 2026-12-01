





export const COMMON_ERAS = [1, 4, 5, 7];


export const MAX_AREA_TO_ERA = 4;

export const MAX_MINUTES = 20;

export type TimeResult = {

  area: number;

  minutes: number;

  timesEra: number;

  largeArea: boolean;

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


export function parseNumber(value: string) {
  return Number(value.replace(",", "."));
}
