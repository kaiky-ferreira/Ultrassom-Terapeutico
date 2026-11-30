import Container from "../components/ui/Container";
import ChatPanel from "../features/chat/ChatPanel";

export default function AssistantPage() {
  return <>
    <title>Assistente de IA — Ultrassom Terapêutico</title>
    <Container className="py-6 sm:py-8">
      <section className="mx-auto flex h-[min(56rem,calc(100dvh-11rem))] min-h-[34rem] max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-800">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
              <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-semibold text-slate-950 sm:text-lg">Assistente de IA</h1>
            <p className="text-sm text-slate-500">Ultrassom terapêutico</p>
          </div>
          <span className="hidden rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 sm:inline-flex">Apoio ao estudo</span>
        </header>
        <ChatPanel className="flex-1" />
      </section>
    </Container>
  </>;
}
