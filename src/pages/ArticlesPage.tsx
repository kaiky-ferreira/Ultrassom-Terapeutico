import Container from "../components/ui/Container";
import ArticleCard from "../features/articles/ArticleCard";
import ArticleSearch from "../features/articles/ArticleSearch";
import { topics } from "../data/topics";
import { Link } from "react-router";

export default function ArticlesPage() {
  return <>
    <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas"><Container className="py-10 sm:py-14"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">Consulta rápida</p><h1 className="mt-3 text-4xl font-semibold text-slate-950">Resumos de ultrassom terapêutico</h1><p className="mt-4 max-w-3xl text-lg leading-8 text-slate-700">Conteúdo conciso para revisar conceitos, parâmetros, efeitos, segurança e evidências.</p><ArticleSearch className="mt-7 max-w-2xl" /></Container></header>
    <Container className="py-8"><div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-5"><div><h2 className="text-xl font-semibold text-slate-950">Pulsado ou contínuo?</h2><p className="mt-1 text-sm leading-6 text-slate-700">Compare os modos e abra o resumo específico de cada um.</p></div><Link to="/modos" className="rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800">Comparar modos</Link></div><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{topics.map(topic => <ArticleCard key={topic.id} topic={topic} />)}</div></Container>
  </>;
}
