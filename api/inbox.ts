/**
 * Função serverless da Vercel: POST /api/inbox
 *
 * Mensagens entre visitantes e profissionais ("falar com um humano"), agendamento
 * de consultas e login dos profissionais. Corpo JSON: { action, ...dados }.
 *
 * Visitante (identificado por um id aleatório guardado no navegador dele):
 *   visitor.send  { visitorId, name?, text }
 *   visitor.poll  { visitorId }
 *   booking.slots  { date }                       → horários livres/ocupados do dia
 *   booking.create { name, cpf, phone, email?, reason?, date, time, consent }
 * Profissional (cabeçalho Authorization: Bearer <token>):
 *   admin.login   { email, password }            → { token, name, email, exp }
 *   admin.list                                    → conversas
 *   admin.thread  { visitorId }                   → mensagens + anotações internas
 *   admin.reply   { visitorId, text }
 *   admin.note    { visitorId, text }             → anotações internas da conversa
 *   admin.bookings                                → consultas agendadas
 *   admin.booking { id, status }                  → pendente | confirmada | cancelada
 *
 * Variáveis de ambiente:
 *   ADMIN_USERS   JSON: [{"name":"Dra. Ana","email":"ana@exemplo.com","password":"..."}]
 *   ADMIN_SECRET  texto longo e aleatório (assina o login dos profissionais)
 *   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN   banco (Vercel → Storage → Upstash Redis)
 *   INBOX_STORE=memory   só para testes locais (memória do processo; NÃO use em produção)
 */
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "./_env.ts";

type Msg = { id: string; from: "visitor" | "admin"; author?: string; text: string; ts: number };
type Meta = {
  id: string;
  name: string;
  lastText: string;
  lastTs: number;
  unreadAdmin: number;
  unreadVisitor: number;
};

type BookingStatus = "pendente" | "confirmada" | "cancelada";
type Booking = {
  id: string;
  name: string;
  /** Texto livre: não há validação de formato. */
  cpf: string;
  phone: string;
  email: string;
  reason: string;
  date: string; // AAAA-MM-DD
  time: string; // HH:MM
  status: BookingStatus;
  createdAt: number;
};

interface Store {
  /** Reserva o horário; false se já estiver ocupado (operação atômica no Redis). */
  claimSlot(date: string, time: string): Promise<boolean>;
  releaseSlot(date: string, time: string): Promise<void>;
  takenSlots(date: string): Promise<string[]>;
  putBooking(booking: Booking): Promise<void>;
  getBooking(id: string): Promise<Booking | null>;
  allBookings(): Promise<Booking[]>;
  push(id: string, message: Msg): Promise<void>;
  messages(id: string): Promise<Msg[]>;
  meta(id: string): Promise<Meta | null>;
  setMeta(meta: Meta): Promise<void>;
  conversations(): Promise<Meta[]>;
  notes(id: string): Promise<string>;
  setNotes(id: string, text: string): Promise<void>;
}

const MAX_TEXT = 1000;
const MAX_NOTES = 4000;
const KEEP_MESSAGES = 300;
const TOKEN_HOURS = 12;

// ---- Agendamento ------------------------------------------------------------------
// Consultas de 1 hora, de segunda a sexta, das 9h às 17h (o último horário começa às 16h).
const SLOT_TIMES = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];
const DAYS_AHEAD = 60;
const TIMEZONE = "America/Sao_Paulo";

/** Data (AAAA-MM-DD) e hora (HH:MM) agora, no fuso do Brasil. */
function nowInBrazil() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Devolve a mensagem de erro, ou null se a data é válida para agendar. */
function dateError(date: unknown): string | null {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Data inválida.";
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return "Data inválida.";

  const today = nowInBrazil().date;
  if (date < today) return "Escolha uma data a partir de hoje.";
  if (date > addDays(today, DAYS_AHEAD)) return `Só é possível agendar para os próximos ${DAYS_AHEAD} dias.`;
  const weekday = parsed.getUTCDay();
  if (weekday === 0 || weekday === 6) return "Atendemos de segunda a sexta.";
  return null;
}

/** Horário que já passou (hoje) ou que começa em menos de 1 hora. */
function slotTooSoon(date: string, time: string) {
  const now = nowInBrazil();
  if (date !== now.date) return false;
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  return minutes(time) < minutes(now.time) + 60;
}

// ---- Armazenamento --------------------------------------------------------------

/** Memória do processo (só testes locais). Sobrevive a recargas do servidor de desenvolvimento. */
function memoryStore(): Store {
  const g = globalThis as unknown as {
    __inbox?: {
      msgs: Map<string, Msg[]>;
      metas: Map<string, Meta>;
      notes: Map<string, string>;
      slots?: Map<string, Set<string>>;
      bookings?: Map<string, Booking>;
    };
  };
  g.__inbox ??= { msgs: new Map(), metas: new Map(), notes: new Map() };
  const db = g.__inbox;
  db.slots ??= new Map();
  db.bookings ??= new Map();
  const slots = db.slots;
  const bookings = db.bookings;

  return {
    async claimSlot(date, time) {
      const taken = slots.get(date) ?? new Set<string>();
      if (taken.has(time)) return false;
      taken.add(time);
      slots.set(date, taken);
      return true;
    },
    async releaseSlot(date, time) {
      slots.get(date)?.delete(time);
    },
    async takenSlots(date) {
      return [...(slots.get(date) ?? [])];
    },
    async putBooking(booking) {
      bookings.set(booking.id, booking);
    },
    async getBooking(id) {
      return bookings.get(id) ?? null;
    },
    async allBookings() {
      return [...bookings.values()];
    },
    async push(id, message) {
      const list = db.msgs.get(id) ?? [];
      list.push(message);
      db.msgs.set(id, list.slice(-KEEP_MESSAGES));
    },
    async messages(id) {
      return db.msgs.get(id) ?? [];
    },
    async meta(id) {
      return db.metas.get(id) ?? null;
    },
    async setMeta(meta) {
      db.metas.set(meta.id, meta);
    },
    async conversations() {
      return [...db.metas.values()];
    },
    async notes(id) {
      return db.notes.get(id) ?? "";
    },
    async setNotes(id, text) {
      db.notes.set(id, text);
    },
  };
}

/** Upstash Redis via REST (plano gratuito, sem cartão). */
function upstashStore(url: string, token: string): Store {
  async function redis(...command: (string | number)[]) {
    const response = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(command),
    });
    if (!response.ok) throw new Error(`Upstash respondeu ${response.status}`);
    return ((await response.json()) as { result: unknown }).result;
  }

  return {
    async claimSlot(date, time) {
      // SADD devolve 1 só para quem adiciona primeiro: duas pessoas não levam o mesmo horário.
      return (await redis("SADD", `slots:${date}`, time)) === 1;
    },
    async releaseSlot(date, time) {
      await redis("SREM", `slots:${date}`, time);
    },
    async takenSlots(date) {
      return (await redis("SMEMBERS", `slots:${date}`)) as string[];
    },
    async putBooking(booking) {
      await redis("SET", `booking:${booking.id}`, JSON.stringify(booking));
      await redis("SADD", "bookings", booking.id);
    },
    async getBooking(id) {
      const raw = (await redis("GET", `booking:${id}`)) as string | null;
      return raw ? (JSON.parse(raw) as Booking) : null;
    },
    async allBookings() {
      const ids = (await redis("SMEMBERS", "bookings")) as string[];
      if (ids.length === 0) return [];
      const raw = (await redis("MGET", ...ids.map((id) => `booking:${id}`))) as (string | null)[];
      return raw.filter((item): item is string => !!item).map((item) => JSON.parse(item) as Booking);
    },
    async push(id, message) {
      await redis("RPUSH", `msgs:${id}`, JSON.stringify(message));
      await redis("LTRIM", `msgs:${id}`, -KEEP_MESSAGES, -1);
    },
    async messages(id) {
      const raw = (await redis("LRANGE", `msgs:${id}`, 0, -1)) as string[];
      return raw.map((item) => JSON.parse(item) as Msg);
    },
    async meta(id) {
      const raw = (await redis("GET", `meta:${id}`)) as string | null;
      return raw ? (JSON.parse(raw) as Meta) : null;
    },
    async setMeta(meta) {
      await redis("SET", `meta:${meta.id}`, JSON.stringify(meta));
      await redis("SADD", "convs", meta.id);
    },
    async conversations() {
      const ids = (await redis("SMEMBERS", "convs")) as string[];
      if (ids.length === 0) return [];
      const raw = (await redis("MGET", ...ids.map((id) => `meta:${id}`))) as (string | null)[];
      return raw.filter((item): item is string => !!item).map((item) => JSON.parse(item) as Meta);
    },
    async notes(id) {
      return ((await redis("GET", `notes:${id}`)) as string | null) ?? "";
    },
    async setNotes(id, text) {
      await redis("SET", `notes:${id}`, text);
    },
  };
}

function getStore(): Store | null {
  const url = env("UPSTASH_REDIS_REST_URL");
  const token = env("UPSTASH_REDIS_REST_TOKEN");
  if (url && token) return upstashStore(url, token);
  if (env("INBOX_STORE") === "memory") return memoryStore();
  return null;
}

// ---- Login dos profissionais -----------------------------------------------------
type AdminUser = { name: string; email: string; password: string };

function adminUsers(): AdminUser[] {
  try {
    const list = JSON.parse(env("ADMIN_USERS") || "[]") as AdminUser[];
    return Array.isArray(list)
      ? list.filter((user) => user?.email && user?.password && user?.name)
      : [];
  } catch {
    return [];
  }
}

const sha = (value: string) => createHash("sha256").update(value).digest();
const sameText = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

function secret() {
  const value = env("ADMIN_SECRET") || "";
  return value.length >= 16 ? value : null;
}

const sign = (payload: string, key: string) =>
  createHmac("sha256", key).update(payload).digest("base64url");

function makeToken(user: AdminUser, key: string) {
  const exp = Date.now() + TOKEN_HOURS * 3600_000;
  const payload = Buffer.from(JSON.stringify({ email: user.email, name: user.name, exp })).toString("base64url");
  return { token: `${payload}.${sign(payload, key)}`, exp };
}

function readToken(request: Request): { email: string; name: string } | null {
  const key = secret();
  const header = request.headers.get("authorization") ?? "";
  const [payload, signature] = header.replace(/^Bearer\s+/i, "").split(".");
  if (!key || !payload || !signature || !sameText(signature, sign(payload, key))) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      email: string;
      name: string;
      exp: number;
    };
    // O profissional precisa continuar existindo em ADMIN_USERS.
    const stillAdmin = adminUsers().some((user) => user.email === data.email);
    return data.exp > Date.now() && stillAdmin ? { email: data.email, name: data.name } : null;
  } catch {
    return null;
  }
}

// ---- Limite de uso por IP (melhor esforço: fica na memória da função) --------------
const hits = new Map<string, number[]>();

function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  hits.set(key, [...recent, now]);
  return true;
}

// ---- Utilidades ----------------------------------------------------------------------
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const isVisitorId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);

type Body = {
  action?: string;
  visitorId?: unknown;
  name?: unknown;
  text?: unknown;
  email?: unknown;
  password?: unknown;
  date?: unknown;
  time?: unknown;
  phone?: unknown;
  cpf?: unknown;
  reason?: unknown;
  consent?: unknown;
  id?: unknown;
  status?: unknown;
};

export async function POST(request: Request) {
  const maybeStore = getStore();

  let body: Body;
  try {
    const raw = await request.text();
    if (raw.length > 8000) return json({ error: "Mensagem muito grande." }, 413);
    body = JSON.parse(raw) as Body;
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }

  // O login dos profissionais não usa o banco; todo o resto (mensagens, consultas) usa.
  if (!maybeStore && body.action !== "admin.login") {
    return json({ error: "O atendimento por mensagem ainda não foi configurado." }, 503);
  }
  const store = maybeStore as Store;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

  try {
    switch (body.action) {
      // ---------- Visitante ----------
      case "visitor.send": {
        if (!isVisitorId(body.visitorId)) return json({ error: "Pedido inválido." }, 400);
        const text = clean(body.text, MAX_TEXT);
        if (!text) return json({ error: "Escreva uma mensagem." }, 400);
        if (!allow(`send:${ip}`, 20, 10 * 60_000)) {
          return json({ error: "Muitas mensagens em pouco tempo. Aguarde um pouco." }, 429);
        }

        const id = body.visitorId;
        const now = Date.now();
        await store.push(id, { id: randomUUID(), from: "visitor", text, ts: now });

        const meta = (await store.meta(id)) ?? {
          id,
          name: "Visitante",
          lastText: "",
          lastTs: 0,
          unreadAdmin: 0,
          unreadVisitor: 0,
        };
        const name = clean(body.name, 60);
        await store.setMeta({
          ...meta,
          name: name || meta.name,
          lastText: text.slice(0, 90),
          lastTs: now,
          unreadAdmin: meta.unreadAdmin + 1,
        });
        return json({ ok: true });
      }

      case "visitor.poll": {
        if (!isVisitorId(body.visitorId)) return json({ error: "Pedido inválido." }, 400);
        const id = body.visitorId;
        const meta = await store.meta(id);
        if (meta && meta.unreadVisitor > 0) await store.setMeta({ ...meta, unreadVisitor: 0 });
        return json({ messages: await store.messages(id), unread: meta?.unreadVisitor ?? 0 });
      }

      // ---------- Agendamento (público) ----------
      case "booking.slots": {
        const error = dateError(body.date);
        if (error) return json({ error }, 400);

        const date = body.date as string;
        const taken = new Set(await store.takenSlots(date));
        return json({
          date,
          slots: SLOT_TIMES.map((time) => ({
            time,
            available: !taken.has(time) && !slotTooSoon(date, time),
          })),
        });
      }

      case "booking.create": {
        const name = clean(body.name, 80);
        const cpf = clean(body.cpf, 20); // sem validação de formato, a pedido
        const phone = clean(body.phone, 30).replace(/[^\d+() -]/g, "");
        const email = clean(body.email, 120);
        const reason = clean(body.reason, 300);
        const time = typeof body.time === "string" ? body.time : "";
        const phoneDigits = phone.replace(/\D/g, "");

        if (name.length < 2) return json({ error: "Informe seu nome." }, 400);
        if (!cpf) return json({ error: "Informe seu CPF." }, 400);
        if (phoneDigits.length < 10 || phoneDigits.length > 13) {
          return json({ error: "Informe um telefone válido, com DDD." }, 400);
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: "E-mail inválido." }, 400);
        }
        if (body.consent !== true) {
          return json({ error: "É preciso concordar com o uso dos dados para o agendamento." }, 400);
        }
        const error = dateError(body.date);
        if (error) return json({ error }, 400);
        if (!SLOT_TIMES.includes(time)) return json({ error: "Horário inválido." }, 400);

        const date = body.date as string;
        if (slotTooSoon(date, time)) {
          return json({ error: "Esse horário não está mais disponível. Escolha outro." }, 409);
        }
        if (!allow(`book:${ip}`, 5, 60 * 60_000)) {
          return json({ error: "Muitos agendamentos em pouco tempo. Tente mais tarde." }, 429);
        }

        if (!(await store.claimSlot(date, time))) {
          return json({ error: "Esse horário acabou de ser ocupado. Escolha outro." }, 409);
        }

        const booking: Booking = {
          id: randomUUID().slice(0, 8).toUpperCase(),
          name,
          cpf,
          phone,
          email,
          reason,
          date,
          time,
          status: "pendente",
          createdAt: Date.now(),
        };
        try {
          await store.putBooking(booking);
        } catch (failure) {
          await store.releaseSlot(date, time); // não deixa o horário preso sem consulta
          throw failure;
        }
        return json({ ok: true, booking: { id: booking.id, date, time } });
      }

      // ---------- Profissional ----------
      case "admin.login": {
        const key = secret();
        const users = adminUsers();
        if (!key || users.length === 0) {
          return json({ error: "O login de profissionais ainda não foi configurado." }, 503);
        }
        if (!allow(`login:${ip}`, 10, 10 * 60_000)) {
          return json({ error: "Muitas tentativas. Aguarde alguns minutos." }, 429);
        }

        const email = clean(body.email, 120).toLowerCase();
        const password = typeof body.password === "string" ? body.password : "";
        const user = users.find((item) => item.email.toLowerCase() === email);

        // Compara sempre, para não revelar se o e-mail existe.
        const passwordOk = sameText(password, user?.password ?? randomUUID());
        if (!user || !passwordOk) return json({ error: "E-mail ou senha incorretos." }, 401);

        const { token, exp } = makeToken(user, key);
        return json({ token, exp, name: user.name, email: user.email });
      }

      case "admin.bookings":
      case "admin.booking": {
        const admin = readToken(request);
        if (!admin) return json({ error: "Sessão expirada. Entre novamente." }, 401);

        if (body.action === "admin.bookings") {
          const list = await store.allBookings();
          return json({
            bookings: list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
          });
        }

        const status = body.status;
        if (status !== "pendente" && status !== "confirmada" && status !== "cancelada") {
          return json({ error: "Status inválido." }, 400);
        }
        const booking = typeof body.id === "string" ? await store.getBooking(body.id) : null;
        if (!booking) return json({ error: "Consulta não encontrada." }, 404);

        if (booking.status !== "cancelada" && status === "cancelada") {
          await store.releaseSlot(booking.date, booking.time); // o horário volta a ficar livre
        } else if (booking.status === "cancelada" && status !== "cancelada") {
          if (!(await store.claimSlot(booking.date, booking.time))) {
            return json({ error: "Esse horário já foi reservado por outra pessoa." }, 409);
          }
        }
        await store.putBooking({ ...booking, status });
        return json({ ok: true });
      }

      case "admin.list":
      case "admin.thread":
      case "admin.reply":
      case "admin.note": {
        const admin = readToken(request);
        if (!admin) return json({ error: "Sessão expirada. Entre novamente." }, 401);

        if (body.action === "admin.list") {
          const list = await store.conversations();
          return json({ conversations: list.sort((a, b) => b.lastTs - a.lastTs) });
        }

        if (!isVisitorId(body.visitorId)) return json({ error: "Pedido inválido." }, 400);
        const id = body.visitorId;
        const meta = await store.meta(id);
        if (!meta) return json({ error: "Conversa não encontrada." }, 404);

        if (body.action === "admin.thread") {
          if (meta.unreadAdmin > 0) await store.setMeta({ ...meta, unreadAdmin: 0 });
          return json({ meta, messages: await store.messages(id), notes: await store.notes(id) });
        }

        if (body.action === "admin.note") {
          await store.setNotes(id, clean(body.text, MAX_NOTES));
          return json({ ok: true });
        }

        const text = clean(body.text, MAX_TEXT);
        if (!text) return json({ error: "Escreva uma mensagem." }, 400);
        const now = Date.now();
        await store.push(id, { id: randomUUID(), from: "admin", author: admin.name, text, ts: now });
        await store.setMeta({
          ...meta,
          lastText: `${admin.name}: ${text}`.slice(0, 90),
          lastTs: now,
          unreadVisitor: meta.unreadVisitor + 1,
        });
        return json({ ok: true });
      }

      default:
        return json({ error: "Ação desconhecida." }, 400);
    }
  } catch {
    return json({ error: "Erro no servidor de mensagens." }, 500);
  }
}
