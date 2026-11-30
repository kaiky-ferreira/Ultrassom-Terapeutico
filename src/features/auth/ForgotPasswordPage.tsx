import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { getPasswordCriteria, isStrongPassword } from "./passwordRules";
import RecoveryCodePanel from "./RecoveryCodePanel";
import { useAuth } from "./useAuth";

const fieldClass =
  "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500";

/** Redefinição de senha com o código de recuperação recebido no cadastro. */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [newCode, setNewCode] = useState<string | null>(null);

  const criteria = getPasswordCriteria(password);
  const matches = confirm.length > 0 && password === confirm;
  const canSubmit = isStrongPassword(password) && matches && !saving;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setError("");
    setSaving(true);
    const result = await resetPassword(email.trim(), code, password);
    setSaving(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setNewCode(result.recoveryCode ?? "");
  }

  if (newCode) {
    return (
      <RecoveryCodePanel
        code={newCode}
        title="Senha alterada!"
        onContinue={() => navigate("/entrar", { replace: true })}
      />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-center text-2xl font-bold text-emerald-700">
          Recuperar senha
        </h1>
        <p className="mb-6 text-center text-sm text-slate-600">
          Informe seu e-mail e o código de recuperação que você recebeu ao criar
          a conta.
        </p>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="rec-email" className="mb-2 block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="rec-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="rec-code" className="mb-2 block text-sm font-medium text-slate-700">
              Código de recuperação
            </label>
            <input
              id="rec-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              required
              className={`${fieldClass} font-mono uppercase tracking-wider`}
            />
          </div>

          <div>
            <label htmlFor="rec-password" className="mb-2 block text-sm font-medium text-slate-700">
              Nova senha
            </label>
            <input
              id="rec-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
              className={fieldClass}
            />
          </div>

          <ul className="space-y-1" aria-live="polite">
            {criteria.map((criterion) => (
              <li
                key={criterion.label}
                className={`text-sm ${criterion.met ? "text-emerald-700" : "text-slate-500"}`}
              >
                {criterion.met ? "✓" : "○"} {criterion.label}
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor="rec-confirm" className="mb-2 block text-sm font-medium text-slate-700">
              Confirmar nova senha
            </label>
            <input
              id="rec-confirm"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              required
              className={fieldClass}
            />
            {confirm && (
              <p className={`mt-2 text-sm ${matches ? "text-emerald-700" : "text-red-600"}`}>
                {matches ? "✓ As senhas coincidem." : "As senhas não coincidem."}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            {showPassword ? "Ocultar senha" : "Mostrar senha"}
          </button>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {saving ? "Salvando..." : "Salvar nova senha"}
          </button>
        </form>

        <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
          Perdeu o código? Como as contas ficam guardadas neste navegador, não
          há como recuperá-lo. Você pode criar uma nova conta.
        </p>

        <Link
          to="/entrar"
          className="mt-5 block w-full text-center text-sm font-medium text-emerald-700 hover:underline"
        >
          Voltar para o login
        </Link>
      </div>
    </div>
  );
}
