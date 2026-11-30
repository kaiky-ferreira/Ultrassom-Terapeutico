import type { SupportMessage } from "../support/SupportContext";

export type Conversation = {
  id: string;
  name: string;
  lastText: string;
  lastTs: number;
  unreadAdmin: number;
};

export type BookingStatus = "pendente" | "confirmada" | "cancelada";

export type Booking = {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  reason: string;
  date: string;
  time: string;
  status: BookingStatus;
  createdAt: number;
};

export type Thread = {
  meta: Conversation;
  messages: SupportMessage[];
  /** Anotações internas dos profissionais (o visitante nunca as vê). */
  notes: string;
};

export class AdminApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Chama /api/inbox como profissional (token no cabeçalho). */
export async function adminCall<T>(
  token: string,
  body: Record<string, unknown>
): Promise<T> {
  const response = await fetch("/api/inbox", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok || !data) {
    throw new AdminApiError(
      (data as { error?: string } | null)?.error ?? "Não foi possível falar com o servidor.",
      response.status
    );
  }

  return data;
}
