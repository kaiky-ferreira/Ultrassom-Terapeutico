/**
 * Contas, favoritos e destaques guardados no próprio navegador (localStorage).
 * Não há servidor: os dados ficam neste aparelho e neste navegador.
 *
 * Senhas e códigos de recuperação nunca são guardados em texto: usa-se
 * PBKDF2-SHA256 com sal aleatório (WebCrypto).
 */
import type { NewHighlight, SavedHighlight } from "./highlights";

export type AccountUser = {
  id: string;
  email: string;
  /** Nome de exibição (profissionais). */
  name?: string;
  /** true para profissionais (login pelo servidor). */
  admin?: boolean;
};

type StoredUser = AccountUser & {
  salt: string;
  hash: string;
  recoverySalt: string;
  recoveryHash: string;
  createdAt: string;
};

const USERS_KEY = "ultrassom_users";
const SESSION_KEY = "ultrassom_session";
const favoritesKey = (userId: string) => `ultrassom_favorites_${userId}`;
const highlightsKey = (userId: string) => `ultrassom_highlights_${userId}`;

const PBKDF2_ITERATIONS = 150_000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

// ---- Acesso seguro ao localStorage ------------------------------------------

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error(
      "Não foi possível salvar neste navegador. Verifique se o armazenamento do site não está bloqueado."
    );
  }
}

// ---- Criptografia -------------------------------------------------------------

function toBase64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

function randomSalt() {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)));
}

async function derive(secret: string, salt: string) {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Este navegador não permite criar contas com segurança. Use uma conexão segura (https)."
    );
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: fromBase64(salt),
      iterations: PBKDF2_ITERATIONS,
    },
    key,
    256
  );
  return toBase64(new Uint8Array(bits));
}

function newRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]);
  return [0, 4, 8, 12].map((start) => chars.slice(start, start + 4).join("")).join("-");
}

const normalizeCode = (code: string) =>
  code.toUpperCase().replace(/[^A-Z0-9]/g, "");
const normalizeEmail = (email: string) => email.trim().toLowerCase();

// ---- Contas -------------------------------------------------------------------

const readUsers = () => readJson<StoredUser[]>(USERS_KEY, []);
const publicUser = ({ id, email }: StoredUser): AccountUser => ({ id, email });

/** Cria a conta e devolve o código de recuperação (mostrado uma única vez). */
export async function registerUser(email: string, password: string) {
  const normalized = normalizeEmail(email);
  const users = readUsers();

  if (users.some((user) => user.email === normalized)) {
    throw new Error("Já existe uma conta com este e-mail neste navegador.");
  }

  const recoveryCode = newRecoveryCode();
  const salt = randomSalt();
  const recoverySalt = randomSalt();

  const user: StoredUser = {
    id: crypto.randomUUID(),
    email: normalized,
    salt,
    hash: await derive(password, salt),
    recoverySalt,
    recoveryHash: await derive(normalizeCode(recoveryCode), recoverySalt),
    createdAt: new Date().toISOString(),
  };

  writeJson(USERS_KEY, [...users, user]);
  return { user: publicUser(user), recoveryCode };
}

export async function loginUser(email: string, password: string) {
  const user = readUsers().find((item) => item.email === normalizeEmail(email));
  const genericError = new Error("E-mail ou senha incorretos.");

  if (!user) throw genericError;
  if ((await derive(password, user.salt)) !== user.hash) throw genericError;

  return publicUser(user);
}

/** Define uma nova senha a partir do e-mail e do código de recuperação. */
export async function resetPassword(
  email: string,
  recoveryCode: string,
  newPassword: string
) {
  const users = readUsers();
  const index = users.findIndex((item) => item.email === normalizeEmail(email));
  const invalid = new Error("E-mail ou código de recuperação incorretos.");

  if (index < 0) throw invalid;

  const user = users[index];
  const codeHash = await derive(normalizeCode(recoveryCode), user.recoverySalt);
  if (codeHash !== user.recoveryHash) throw invalid;

  // Gera também um novo código, porque o anterior já foi usado.
  const newCode = newRecoveryCode();
  const salt = randomSalt();
  const recoverySalt = randomSalt();
  const updated: StoredUser = {
    ...user,
    salt,
    hash: await derive(newPassword, salt),
    recoverySalt,
    recoveryHash: await derive(normalizeCode(newCode), recoverySalt),
  };

  const next = [...users];
  next[index] = updated;
  writeJson(USERS_KEY, next);
  return { user: publicUser(updated), recoveryCode: newCode };
}

// ---- Sessão --------------------------------------------------------------------

export function setSession(userId: string) {
  writeJson(SESSION_KEY, userId);
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Sem armazenamento: nada a limpar.
  }
}

export function readSessionUser(): AccountUser | null {
  const userId = readJson<string | null>(SESSION_KEY, null);
  const user = readUsers().find((item) => item.id === userId);
  return user ? publicUser(user) : null;
}

// ---- Favoritos -------------------------------------------------------------------

export function getFavorites(userId: string) {
  return readJson<string[]>(favoritesKey(userId), []);
}

export function addFavorite(userId: string, topicId: string) {
  const current = getFavorites(userId);
  if (!current.includes(topicId)) writeJson(favoritesKey(userId), [...current, topicId]);
}

export function removeFavorite(userId: string, topicId: string) {
  writeJson(
    favoritesKey(userId),
    getFavorites(userId).filter((id) => id !== topicId)
  );
}

// ---- Destaques -------------------------------------------------------------------

/** Mais recentes primeiro. */
export function getHighlights(userId: string) {
  return readJson<SavedHighlight[]>(highlightsKey(userId), []);
}

/** Salva os destaques novos (ignora os já existentes) e devolve os criados. */
export function addHighlights(userId: string, selections: NewHighlight[]) {
  const current = getHighlights(userId);
  const created: SavedHighlight[] = selections
    .filter(
      (selection) =>
        !current.some(
          (item) =>
            item.block_id === selection.block_id &&
            item.start_offset === selection.start_offset &&
            item.end_offset === selection.end_offset
        )
    )
    .map((selection) => ({
      ...selection,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    }));

  writeJson(highlightsKey(userId), [...created, ...current]);
  return created;
}

export function removeHighlight(userId: string, highlightId: string) {
  writeJson(
    highlightsKey(userId),
    getHighlights(userId).filter((item) => item.id !== highlightId)
  );
}

// ---- Sessão de profissional (login validado pelo servidor) ------------------------

export type AdminSession = { token: string; exp: number; name: string; email: string };

const ADMIN_KEY = "ultrassom_admin";

export function setAdminSession(session: AdminSession) {
  writeJson(ADMIN_KEY, session);
}

export function clearAdminSession() {
  try {
    window.localStorage.removeItem(ADMIN_KEY);
  } catch {
    // Sem armazenamento: nada a limpar.
  }
}

/** Sessão de profissional ainda válida (ou null se não há ou se expirou). */
export function readAdminSession(): AdminSession | null {
  const session = readJson<AdminSession | null>(ADMIN_KEY, null);
  return session && session.exp > Date.now() ? session : null;
}

// ---- Anotações -----------------------------------------------------------------------

export type Note = {
  id: string;
  /** Artigo a que a anotação se refere (null = anotação livre). */
  topicId: string | null;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

const notesKey = (userId: string) => `ultrassom_notes_${userId}`;

/** Mais recentemente alteradas primeiro. */
export function getNotes(userId: string) {
  return readJson<Note[]>(notesKey(userId), []).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

/** Cria ou atualiza uma anotação (pelo id). */
export function saveNote(
  userId: string,
  note: Pick<Note, "topicId" | "title" | "body"> & { id?: string }
) {
  const all = readJson<Note[]>(notesKey(userId), []);
  const now = new Date().toISOString();
  const existing = note.id ? all.find((item) => item.id === note.id) : undefined;

  const saved: Note = existing
    ? { ...existing, topicId: note.topicId, title: note.title, body: note.body, updatedAt: now }
    : {
        id: crypto.randomUUID(),
        topicId: note.topicId,
        title: note.title,
        body: note.body,
        createdAt: now,
        updatedAt: now,
      };

  writeJson(notesKey(userId), [saved, ...all.filter((item) => item.id !== saved.id)]);
  return saved;
}

export function deleteNote(userId: string, noteId: string) {
  writeJson(
    notesKey(userId),
    readJson<Note[]>(notesKey(userId), []).filter((item) => item.id !== noteId)
  );
}
// ---- Progresso de estudo ---------------------------------------------------------------

const progressKey = (userId: string) => `ultrassom_progress_${userId}`;

/** Ids dos artigos marcados como estudados. */
export function getStudied(userId: string) {
  return readJson<string[]>(progressKey(userId), []);
}

export function toggleStudied(userId: string, topicId: string) {
  const current = getStudied(userId);
  writeJson(
    progressKey(userId),
    current.includes(topicId)
      ? current.filter((id) => id !== topicId)
      : [...current, topicId]
  );
}