import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import Logo from "../../components/ui/Logo";
import { useAuth } from "../auth/useAuth";

/** Login dos profissionais (validado pelo servidor). */
export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, signInAdmin } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const destination =
    (location.state as { from?: { pathname: string } } | null)?.from?.pathname ??
    "/profissional";

  useEffect(() => {
    if (isAdmin) navigate(destination, { replace: true });
  }, [isAdmin, destination, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const message = await signInAdmin(email.trim(), password);
    setLoading(false);
    if (message) setError(message);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <Link to="/" className="mb-6 flex justify-center" aria-label="Voltar ao site">
          <Logo />
        </Link>

        <h1 className="mb-1 text-center font-display text-2xl font-bold text-slate-950">
          Área do profissional
        </h1>
        <p className="mb-6 text-center text-sm text-slate-600">
          Acesso restrito a profissionais cadastrados.
        </p>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-slate-700">
              Senha
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brand-700 py-3 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <Link
          to="/"
          className="mt-6 block text-center text-sm font-medium text-brand-800 hover:underline"
        >
          Voltar ao site
        </Link>
      </div>
    </div>
  );
}
