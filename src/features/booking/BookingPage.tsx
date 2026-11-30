import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import Container from "../../components/ui/Container";
import { useAuth } from "../auth/useAuth";
import {
  addDays,
  BookingUnavailableError,
  createBooking,
  fetchSlots,
  formatLongDate,
  todayInBrazil,
  type BookingConfirmation,
  type Slot,
} from "./bookingApi";

const MAX_DAYS = 60;

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15";

type SlotsState = { date: string; slots?: Slot[]; error?: string };

/** "Marque sua consulta": dados básicos + escolha do dia e do horário (9h às 17h). */
export default function BookingPage() {
  const { user } = useAuth();
  const today = todayInBrazil();

  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(user && !user.admin ? user.email : "");
  const [reason, setReason] = useState("");
  const [consent, setConsent] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slotsState, setSlotsState] = useState<SlotsState | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  // Ao escolher o dia, busca os horários livres.
  useEffect(() => {
    if (!date) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const slots = await fetchSlots(date);
        if (!cancelled) setSlotsState({ date, slots });
      } catch (failure) {
        if (cancelled) return;
        if (failure instanceof BookingUnavailableError) {
          setUnavailable(true);
        } else {
          setSlotsState({
            date,
            error: failure instanceof Error ? failure.message : "Erro inesperado.",
          });
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [date]);

  const loadingSlots = Boolean(date) && slotsState?.date !== date;
  const slots = slotsState?.date === date ? slotsState.slots : undefined;
  const slotsError = slotsState?.date === date ? slotsState.error : undefined;

  function changeDate(value: string) {
    setDate(value);
    setTime("");
    setSlotsState(null);
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!date || !time) {
      setError("Escolha o dia e o horário da consulta.");
      return;
    }

    setSending(true);
    try {
      setConfirmation(
        await createBooking({ name, cpf, phone, email, reason, date, time, consent })
      );
    } catch (failure) {
      if (failure instanceof BookingUnavailableError) {
        setUnavailable(true);
      } else {
        setError(failure instanceof Error ? failure.message : "Erro inesperado.");
        // O horário pode ter sido ocupado por outra pessoa: atualiza a lista.
        setTime("");
        setSlotsState(null);
        void fetchSlots(date)
          .then((fresh) => setSlotsState({ date, slots: fresh }))
          .catch(() => {});
      }
    } finally {
      setSending(false);
    }
  }

  if (confirmation) {
    return (
      <Container className="py-16">
        <div className="mx-auto max-w-xl rounded-3xl border-2 border-green-500 bg-green-50 p-8 text-center shadow-card">
          <p className="text-4xl" aria-hidden="true">✔</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950">
            Consulta solicitada!
          </h1>
          <p className="mt-4 text-lg leading-8 text-slate-800">
            <strong>{formatLongDate(confirmation.date)}</strong>
            <br />
            às <strong>{confirmation.time}</strong>
          </p>
          <p className="mt-4 text-slate-700">
            Código do agendamento:{" "}
            <strong className="font-mono text-lg">{confirmation.id}</strong>
          </p>
          <p className="mt-4 text-sm leading-6 text-slate-700">
            Um profissional vai confirmar o horário pelo telefone informado. Para
            remarcar ou cancelar, informe esse código.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800"
            >
              Voltar ao início
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                changeDate("");
                setReason("");
                setCpf("");
                setConsent(false);
              }}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-900 hover:bg-slate-50"
            >
              Marcar outra consulta
            </button>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <>
      <title>Marque sua consulta — Ultrassom Terapêutico</title>

      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
            Agendamento
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-5xl">
            Marque sua consulta
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-8 text-slate-700">
            Preencha seus dados e escolha um horário. Atendemos de segunda a
            sexta, das 9h às 17h (consultas de 1 hora). Um profissional confirma
            o horário com você.
          </p>
        </Container>
      </header>

      <Container className="py-10">
        {unavailable && (
          <div role="alert" className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <p className="font-semibold text-amber-950">
              O agendamento online não está disponível no momento.
            </p>
            <p className="mt-1 text-sm text-amber-900">
              Tente novamente mais tarde.
            </p>
          </div>
        )}

        <form onSubmit={submit} className="grid gap-8 lg:grid-cols-2">
          {/* 1. Dados */}
          <section
            aria-labelledby="dados-titulo"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
          >
            <h2 id="dados-titulo" className="font-display text-2xl font-semibold text-slate-950">
              1. Seus dados
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="b-name" className="font-semibold text-slate-900">
                  Nome completo
                </label>
                <input
                  id="b-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                  className={field}
                />
              </div>

              <div>
                <label htmlFor="b-cpf" className="font-semibold text-slate-900">
                  CPF
                </label>
                <input
                  id="b-cpf"
                  value={cpf}
                  onChange={(event) => setCpf(event.target.value)}
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={20}
                  required
                  className={field}
                />
              </div>

              <div>
                <label htmlFor="b-phone" className="font-semibold text-slate-900">
                  Telefone / WhatsApp
                </label>
                <input
                  id="b-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="(11) 99999-0000"
                  maxLength={30}
                  required
                  className={field}
                />
              </div>

              <div>
                <label htmlFor="b-email" className="font-semibold text-slate-900">
                  E-mail <span className="font-normal text-slate-500">(opcional)</span>
                </label>
                <input
                  id="b-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  maxLength={120}
                  className={field}
                />
              </div>

              <div>
                <label htmlFor="b-reason" className="font-semibold text-slate-900">
                  Motivo da consulta{" "}
                  <span className="font-normal text-slate-500">(opcional)</span>
                </label>
                <textarea
                  id="b-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Ex.: dor no joelho há duas semanas"
                  className={`${field} resize-y`}
                />
              </div>
            </div>
          </section>

          {/* 2. Dia e horário */}
          <section
            aria-labelledby="horario-titulo"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
          >
            <h2 id="horario-titulo" className="font-display text-2xl font-semibold text-slate-950">
              2. Dia e horário
            </h2>

            <div className="mt-5">
              <label htmlFor="b-date" className="font-semibold text-slate-900">
                Dia
              </label>
              <input
                id="b-date"
                type="date"
                value={date}
                min={today}
                max={addDays(today, MAX_DAYS)}
                onChange={(event) => changeDate(event.target.value)}
                required
                className={field}
              />
              {date && (
                <p className="mt-2 text-sm text-slate-600">{formatLongDate(date)}</p>
              )}
            </div>

            <div className="mt-6">
              <p id="slots-label" className="font-semibold text-slate-900">
                Horário
              </p>

              {!date && (
                <p className="mt-2 text-sm text-slate-600">Escolha um dia para ver os horários.</p>
              )}
              {loadingSlots && <p role="status" className="mt-2 text-sm text-slate-600">Carregando horários...</p>}
              {slotsError && (
                <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                  {slotsError}
                </p>
              )}

              {slots && (
                <div
                  role="radiogroup"
                  aria-labelledby="slots-label"
                  className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4"
                >
                  {slots.map((slot) => {
                    const selected = time === slot.time;

                    return (
                      <button
                        key={slot.time}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!slot.available}
                        onClick={() => setTime(slot.time)}
                        className={`rounded-xl border px-3 py-3 text-base font-semibold transition ${
                          selected
                            ? "border-brand-700 bg-brand-700 text-white"
                            : slot.available
                              ? "border-slate-300 bg-white text-slate-900 hover:border-brand-500 hover:bg-brand-50"
                              : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                        }`}
                      >
                        {slot.time}
                        {!slot.available && <span className="sr-only"> (indisponível)</span>}
                      </button>
                    );
                  })}
                </div>
              )}

              {slots && slots.every((slot) => !slot.available) && (
                <p className="mt-3 text-sm text-amber-800">
                  Não há horários livres neste dia. Escolha outra data.
                </p>
              )}
            </div>
          </section>

          {/* Envio */}
          <div className="lg:col-span-2">
            <label className="flex items-start gap-3 text-sm leading-6 text-slate-800">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                required
                className="mt-1 h-5 w-5 shrink-0 accent-brand-700"
              />
              Concordo que meus dados (inclusive o CPF) sejam usados apenas para o
              agendamento e o contato sobre esta consulta.
            </label>

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending || unavailable}
              className="mt-5 rounded-xl bg-brand-700 px-8 py-4 text-lg font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-50"
            >
              {sending ? "Enviando..." : "Solicitar consulta"}
            </button>
          </div>
        </form>
      </Container>
    </>
  );
}
