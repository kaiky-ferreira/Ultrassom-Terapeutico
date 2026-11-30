import Container from "../../components/ui/Container";
import NotesManager from "./NotesManager";

/** Todas as anotações da pessoa, com busca e filtro por artigo. */
export default function NotesPage() {
  return (
    <>
      <title>Anotações — Ultrassom Terapêutico</title>

      <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
            Anotações
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">
            Seu caderno de estudos
          </h1>
          <p className="mt-2 max-w-2xl text-slate-700">
            Anotações salvas neste navegador. Crie as livres aqui ou, na área de
            Estudos, as ligadas a cada artigo.
          </p>
        </Container>
      </header>

      <Container className="py-8">
        <NotesManager />
      </Container>
    </>
  );
}
