import { createContext } from "react";
import type { AccountUser } from "../../lib/accountStore";

export type AuthContextValue = {
  user: AccountUser | null;
  /** true quando quem está logado é um profissional (login de admin). */
  isAdmin: boolean;
  /** Token do profissional, para chamar as rotas protegidas do servidor. */
  adminToken: string | null;
  /** true enquanto a sessão ainda está sendo verificada (hoje é imediato). */
  loading: boolean;
  /** Entra na conta. Retorna a mensagem de erro, se houver. */
  signIn: (email: string, password: string) => Promise<string | null>;
  /** Entra como profissional (validado pelo servidor). Retorna o erro, se houver. */
  signInAdmin: (email: string, password: string) => Promise<string | null>;
  /** Cria a conta e entra. Em caso de sucesso devolve o código de recuperação. */
  signUp: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; recoveryCode?: string }>;
  signOut: () => Promise<string | null>;
  /** Redefine a senha com o código de recuperação. */
  resetPassword: (
    email: string,
    recoveryCode: string,
    newPassword: string
  ) => Promise<{ error: string | null; recoveryCode?: string }>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
