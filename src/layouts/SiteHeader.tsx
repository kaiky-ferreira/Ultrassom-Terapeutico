import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import Logo from "../components/ui/Logo";
import { useAuth } from "../features/auth/useAuth";
import { useToast } from "../features/feedback/useToast";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? "bg-brand-50 text-brand-800"
      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
  }`;

export default function SiteHeader() {
  const { user, isAdmin, loading, signOut } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleSignOut() {
    const message = await signOut();
    if (message) notify({ tone: "error", message });
  }

  const authActions = loading ? null : user ? (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
    >
      Sair da conta
    </button>
  ) : (
    <>
      <Link
        to="/entrar"
        state={{ from: location }}
        className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
      >
        Entrar
      </Link>
      <Link
        to="/entrar"
        state={{ from: location }}
        className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
      >
        Criar conta
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-[var(--header-height)] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="Ultrassom Terapêutico — página inicial">
          <Logo />
        </Link>

        <nav
          aria-label="Principal"
          className="hidden items-center gap-1 lg:flex"
        >
          <NavLink to="/artigos" className={navLinkClass}>Resumos</NavLink>
          <NavLink to="/calculadora" className={navLinkClass}>Calculadora</NavLink>
          <NavLink to="/seguranca" className={navLinkClass}>Segurança</NavLink>
          <NavLink to="/modos" className={navLinkClass}>Modos</NavLink>
          <NavLink to="/assistente" className={navLinkClass}>IA</NavLink>
          {user && (
            <>
              <NavLink to="/minha-area" className={navLinkClass}>
                Minha área
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/profissional" className={navLinkClass}>
              Painel
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {authActions}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 lg:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-5 w-5"
          >
            {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          // Qualquer link ou botão do menu fecha o painel.
          onClick={() => setMenuOpen(false)}
          className="border-t border-slate-200 bg-white px-5 pb-5 pt-3 lg:hidden"
        >
          <nav aria-label="Principal (móvel)" className="flex flex-col gap-1">
            <NavLink to="/artigos" className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100">Resumos</NavLink>
            <NavLink to="/calculadora" className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100">Calculadora</NavLink>
            <NavLink to="/seguranca" className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100">Segurança</NavLink>
            <NavLink to="/modos" className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100">Pulsado e contínuo</NavLink>
            <NavLink to="/assistente" className="rounded-lg bg-brand-700 px-3 py-3 text-center text-base font-semibold text-white hover:bg-brand-800">Assistente de IA</NavLink>
            {user &&
              (
                [["/minha-area", "Minha área"]] as const
              ).map(([to, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {label}
                </NavLink>
              ))}
            {isAdmin && (
              <NavLink
                to="/profissional"
                className="rounded-lg px-3 py-3 text-base font-semibold text-slate-800 hover:bg-slate-100"
              >
                Painel do profissional
              </NavLink>
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-4 [&>*]:py-3 [&>*]:text-center">
            {authActions}
          </div>
        </div>
      )}
    </header>
  );
}
