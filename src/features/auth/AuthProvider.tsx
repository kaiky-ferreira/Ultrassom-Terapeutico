import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearAdminSession,
  clearSession,
  loginUser,
  readAdminSession,
  readSessionUser,
  registerUser,
  resetPassword as resetStoredPassword,
  setAdminSession,
  setSession,
  type AccountUser,
  type AdminSession,
} from "../../lib/accountStore";
import { AuthContext, type AuthContextValue } from "./AuthContext";

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Ocorreu um erro inesperado. Tente novamente.";

/** O profissional usa as mesmas áreas do site (favoritos, anotações...) com um id próprio. */
const adminAsUser = (admin: AdminSession): AccountUser => ({
  id: `admin-${admin.email}`,
  email: admin.email,
  name: admin.name,
  admin: true,
});

export default function AuthProvider({ children }: { children: ReactNode }) {
  // A sessão fica no navegador, então a leitura é imediata.
  const [account, setAccount] = useState<AccountUser | null>(() => readSessionUser());
  const [admin, setAdmin] = useState<AdminSession | null>(() => readAdminSession());

  // Mantém várias abas sincronizadas (entrar/sair em uma reflete nas outras).
  useEffect(() => {
    const sync = () => {
      setAccount(readSessionUser());
      setAdmin(readAdminSession());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // O login de profissional vence quando existe e ainda não expirou.
  useEffect(() => {
    if (!admin) return;

    const wait = admin.exp - Date.now();
    const timer = window.setTimeout(() => {
      clearAdminSession();
      setAdmin(null);
    }, Math.min(Math.max(wait, 0), 2 ** 31 - 1));
    return () => window.clearTimeout(timer);
  }, [admin]);

  const signIn = useCallback<AuthContextValue["signIn"]>(async (email, password) => {
    try {
      const found = await loginUser(email, password);
      setSession(found.id);
      setAccount(found);
      return null;
    } catch (error) {
      return messageOf(error);
    }
  }, []);

  const signInAdmin = useCallback<AuthContextValue["signInAdmin"]>(async (email, password) => {
    try {
      const response = await fetch("/api/inbox", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "admin.login", email, password }),
      });
      const data = (await response.json().catch(() => null)) as
        | (AdminSession & { error?: string })
        | null;

      if (!response.ok || !data?.token) {
        return data?.error ?? "Não foi possível entrar. Tente novamente.";
      }

      const session: AdminSession = {
        token: data.token,
        exp: data.exp,
        name: data.name,
        email: data.email,
      };
      setAdminSession(session);
      setAdmin(session);
      return null;
    } catch {
      return "Não foi possível falar com o servidor. Verifique sua conexão.";
    }
  }, []);

  const signUp = useCallback<AuthContextValue["signUp"]>(async (email, password) => {
    try {
      const { user: created, recoveryCode } = await registerUser(email, password);
      setSession(created.id);
      setAccount(created);
      return { error: null, recoveryCode };
    } catch (error) {
      return { error: messageOf(error) };
    }
  }, []);

  const signOut = useCallback(async () => {
    clearSession();
    clearAdminSession();
    setAccount(null);
    setAdmin(null);
    return null;
  }, []);

  const resetPassword = useCallback<AuthContextValue["resetPassword"]>(
    async (email, recoveryCode, newPassword) => {
      try {
        const { recoveryCode: newCode } = await resetStoredPassword(
          email,
          recoveryCode,
          newPassword
        );
        return { error: null, recoveryCode: newCode };
      } catch (error) {
        return { error: messageOf(error) };
      }
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: admin ? adminAsUser(admin) : account,
      isAdmin: Boolean(admin),
      adminToken: admin?.token ?? null,
      loading: false,
      signIn,
      signInAdmin,
      signUp,
      signOut,
      resetPassword,
    }),
    [account, admin, signIn, signInAdmin, signUp, signOut, resetPassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
