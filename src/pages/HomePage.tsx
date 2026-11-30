import { Link } from "react-router";
import Container from "../components/ui/Container";

const shortcuts = [
  { href: "/artigos", number: "01", title: "Resumos", text: "Conceitos, parâmetros, efeitos e evidências em consulta rápida." },
  { href: "/modos", number: "02", title: "Pulsado e contínuo", text: "Compare os modos de emissão e veja os resumos individuais." },
  { href: "/artigos/pulsado", number: "03", title: "Ultrassom pulsado", text: "Funcionamento, efeitos, parâmetros e cuidados de aplicação." },
  { href: "/artigos/continuo", number: "04", title: "Ultrassom contínuo", text: "Funcionamento, efeitos, parâmetros e cuidados de aplicação." },
  { href: "/calculadora", number: "05", title: "Calculadora", text: "Explore a relação entre área tratada e ERA do cabeçote." },
  { href: "/seguranca", number: "06", title: "Checklist de segurança", text: "Confira os pontos de atenção antes de iniciar a aplicação." },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-canvas">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <div>
            <p className="inline-flex rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-800">Guia de consulta · Fisioterapia</p>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-tight text-slate-950 sm:text-5xl lg:text-6xl">Ultrassom terapêutico, <span className="text-brand-700">com clareza.</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-700">Consulte conceitos essenciais, entenda os parâmetros e explore o que os resumos de pesquisa apresentam sobre o ultrassom pulsado e contínuo.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/artigos" className="rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white shadow-sm hover:bg-brand-800">Explorar resumos</Link>
              <Link to="/assistente" className="rounded-xl border border-brand-600 bg-white px-5 py-3 font-semibold text-brand-800 hover:bg-brand-50">Perguntar à IA</Link>
            </div>
          </div>
          <figure className="overflow-hidden rounded-[2rem] border-8 border-white bg-white shadow-card-hover">
            <img src="/Aparelho-de-ultrassom-terapeutico-guia-para-fisioterapeutas-1024x683.png" alt="Aparelho de ultrassom terapêutico e sua aplicação em fisioterapia" className="aspect-[4/3] w-full object-cover" />
            <figcaption className="px-4 py-3 text-sm text-slate-600">Imagem ilustrativa do aparelho e da aplicação do ultrassom.</figcaption>
          </figure>
        </Container>
      </section>

      <Container className="py-14 sm:py-20">
        <section className="grid gap-6 rounded-3xl bg-brand-900 p-6 text-white shadow-card sm:grid-cols-[1fr_auto] sm:items-center sm:p-9">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-200">Assistente de IA</p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Tire dúvidas sobre o conteúdo</h2>
            <p className="mt-2 max-w-2xl leading-7 text-brand-100">Pergunte sobre frequência, ERA, modos de emissão e outros conceitos. A resposta indica quando vem dos resumos ou de fontes externas.</p>
          </div>
          <Link to="/assistente" className="inline-flex justify-center rounded-xl bg-white px-5 py-3 font-semibold text-brand-900 hover:bg-brand-50">Abrir assistente</Link>
        </section>

        <section className="pt-14" aria-labelledby="atalhos-titulo">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">Acesso rápido</p>
          <h2 id="atalhos-titulo" className="mt-2 text-3xl font-semibold text-slate-950">Encontre o que precisa</h2>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {shortcuts.map((item) => (
              <Link key={item.href} to={item.href} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover">
                <span className="text-sm font-bold text-brand-700">{item.number}</span>
                <h3 className="mt-4 text-xl font-semibold text-slate-950 group-hover:text-brand-800">{item.title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{item.text}</p>
                <span className="mt-5 inline-block font-semibold text-brand-800">Acessar →</span>
              </Link>
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}
