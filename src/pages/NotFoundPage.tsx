import { Link } from "react-router";
import Container from "../components/ui/Container";

export default function NotFoundPage() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
        Erro 404
      </p>
      <h1 className="mt-3 text-4xl font-semibold text-slate-950">
        Página não encontrada
      </h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-8 text-slate-700">
        O endereço pode ter sido digitado errado ou o artigo não existe mais.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex rounded-xl bg-brand-700 px-5 py-3 text-base font-semibold text-white transition hover:bg-brand-800"
      >
        Voltar para o início
      </Link>
    </Container>
  );
}
