import { useState } from "react";
import { formatLongDate, todayInBrazil } from "../booking/bookingApi";
import type { Booking, BookingStatus } from "./adminApi";

const statusStyle: Record<BookingStatus, string> = {
  pendente: "bg-amber-100 text-amber-900 ring-amber-300",
  confirmada: "bg-green-100 text-green-900 ring-green-300",
  cancelada: "bg-slate-100 text-slate-700 ring-slate-300",
};

type Filter = "proximas" | "pendentes" | "todas";

type AdminBookingsProps = {
  bookings: Booking[];
  onStatus: (id: string, status: BookingStatus) => Promise<void>;
};

/** Consultas marcadas pelos visitantes, para os profissionais confirmarem ou cancelarem. */
export default function AdminBookings({ bookings, onStatus }: AdminBookingsProps) {
  const [filter, setFilter] = useState<Filter>("proximas");
  const [busyId, setBusyId] = useState<string | null>(null);
  const today = todayInBrazil();

  const visible = bookings.filter((booking) => {
    if (filter === "pendentes") return booking.status === "pendente";
    if (filter === "proximas") return booking.date >= today && booking.status !== "cancelada";
    return true;
  });

  const filters: [Filter, string][] = [
    ["proximas", "Próximas"],
    ["pendentes", "Pendentes"],
    ["todas", "Todas"],
  ];

  async function change(id: string, status: BookingStatus) {
    setBusyId(id);
    try {
      await onStatus(id, status);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-label="Consultas agendadas">
      <div role="group" aria-label="Filtrar consultas" className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        {filters.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              filter === id ? "bg-brand-700 text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-700">
          Nenhuma consulta {filter === "pendentes" ? "pendente" : filter === "proximas" ? "futura" : "registrada"} por enquanto.
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((booking) => {
            return (
              <li
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-semibold text-slate-950">
                      {formatLongDate(booking.date)} · {booking.time}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-slate-900">{booking.name}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ring-1 ${statusStyle[booking.status]}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-slate-700 sm:grid-cols-2">
                  {booking.cpf && (
                    <div className="flex gap-2">
                      <dt className="font-semibold">CPF:</dt>
                      <dd>{booking.cpf}</dd>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <dt className="font-semibold">Telefone:</dt>
                    <dd>{booking.phone}</dd>
                  </div>
                  {booking.email && (
                    <div className="flex gap-2">
                      <dt className="font-semibold">E-mail:</dt>
                      <dd>{booking.email}</dd>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <dt className="font-semibold">Código:</dt>
                    <dd className="font-mono">{booking.id}</dd>
                  </div>
                  {booking.reason && (
                    <div className="flex gap-2 sm:col-span-2">
                      <dt className="font-semibold">Motivo:</dt>
                      <dd>{booking.reason}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-4 flex flex-wrap gap-2">
                  {booking.status !== "confirmada" && (
                    <button
                      type="button"
                      disabled={busyId === booking.id}
                      onClick={() => void change(booking.id, "confirmada")}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      Confirmar
                    </button>
                  )}
                  {booking.status !== "cancelada" && (
                    <button
                      type="button"
                      disabled={busyId === booking.id}
                      onClick={() => {
                        if (window.confirm(`Cancelar a consulta de ${booking.name}? O horário volta a ficar livre.`)) {
                          void change(booking.id, "cancelada");
                        }
                      }}
                      className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                  )}
                  {booking.status === "cancelada" && (
                    <button
                      type="button"
                      disabled={busyId === booking.id}
                      onClick={() => void change(booking.id, "pendente")}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Reativar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
