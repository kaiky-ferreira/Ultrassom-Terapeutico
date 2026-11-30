export type Slot = { time: string; available: boolean };

export type BookingRequest = {
  name: string;
  cpf: string;
  phone: string;
  email: string;
  reason: string;
  date: string;
  time: string;
  consent: boolean;
};

export type BookingConfirmation = { id: string; date: string; time: string };

/** O servidor de agendamento não está configurado (sem banco). */
export class BookingUnavailableError extends Error {}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/inbox", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Não foi possível falar com o servidor. Verifique sua conexão.");
  }

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (response.status === 503) throw new BookingUnavailableError();
  if (!response.ok || !data) {
    throw new Error(data?.error ?? "Não foi possível concluir. Tente novamente.");
  }
  return data;
}

export async function fetchSlots(date: string) {
  const data = await call<{ slots: Slot[] }>({ action: "booking.slots", date });
  return data.slots;
}

export async function createBooking(request: BookingRequest) {
  const data = await call<{ booking: BookingConfirmation }>({
    action: "booking.create",
    ...request,
  });
  return data.booking;
}

/** AAAA-MM-DD → "Quinta-feira, 3 de dezembro de 2026". */
export function formatLongDate(date: string) {
  const text = new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Data de hoje (AAAA-MM-DD) no fuso do Brasil. */
export function todayInBrazil() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}
