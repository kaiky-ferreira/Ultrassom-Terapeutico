import { Link } from "react-router";
import Logo from "../components/ui/Logo";
import { topics } from "../data/topics";
import { articlePath } from "../features/articles/utils";

export default function SiteFooter() {
  return (
    <footer className="scheme-fixed mt-20 bg-brand-950 text-slate-300">
      {/* Folga extra embaixo para o botão de acessibilidade não cobrir o texto. */}
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
              Um guia de estudo sobre a física, os parâmetros, a segurança e as
              evidências do ultrassom terapêutico.
            </p>
          </div>

          <nav aria-label="Resumos">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-200">
              Resumos
            </p>
            <ul className="space-y-2 text-sm">
              {topics.map((topic) => (
                <li key={topic.id}>
                  <Link
                    to={articlePath(topic.id)}
                    className="text-slate-300 hover:text-white hover:underline"
                  >
                    {topic.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Sua conta">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-200">
              Ferramentas
            </p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/artigos" className="text-slate-300 hover:text-white hover:underline">Todos os resumos</Link></li>
              <li><Link to="/calculadora" className="text-slate-300 hover:text-white hover:underline">Calculadora</Link></li>
              <li><Link to="/seguranca" className="text-slate-300 hover:text-white hover:underline">Checklist de segurança</Link></li>
              <li><Link to="/assistente" className="text-slate-300 hover:text-white hover:underline">Assistente de IA</Link></li>
              <li>
                <Link
                  to="/minha-area"
                  className="text-slate-300 hover:text-white hover:underline"
                >
                  Favoritos e destaques
                </Link>
              </li>
              <li>
                <Link
                  to="/profissional"
                  className="text-slate-300 hover:text-white hover:underline"
                >
                  Área do profissional
                </Link>
              </li>
              <li>
                <Link
                  to="/entrar"
                  className="text-slate-300 hover:text-white hover:underline"
                >
                  Entrar ou cadastrar
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
