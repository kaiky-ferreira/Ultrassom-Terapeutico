import { createContext } from "react";
import type { AccountUser } from "../../lib/accountStore";

export type AuthContextValue = {
  user: AccountUser | null;

  isAdmin: boolean;

  adminToken: string | null;

  loading: boolean;

  signIn: (email: string, password: string) => Promise<string | null>;

  signInAdmin: (email: string, password: string) => Promise<string | null>;

  signUp: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; recoveryCode?: string }>;
  signOut: () => Promise<string | null>;

  resetPassword: (
    email: string,
    recoveryCode: string,
    newPassword: string
  ) => Promise<{ error: string | null; recoveryCode?: string }>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
