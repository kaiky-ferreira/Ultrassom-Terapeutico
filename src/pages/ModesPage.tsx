import { Link } from "react-router";
import Container from "../components/ui/Container";

const rows = [
  { label: "Emissão", pulsed: "Alterna períodos ligados e pausas.", continuous: "Emissão durante todo o tempo selecionado." },
  { label: "Ciclo de trabalho", pulsed: "Abaixo de 100%, conforme a configuração do aparelho (ex.: 20% ou 50%).", continuous: "100%." },
  { label: "Efeito térmico associado", pulsed: "Pode reduzir o aquecimento médio; não garante ausência de calor.", continuous: "Geralmente associado a maior efeito térmico." },
  { label: "Fases mencionadas na proposta inicial", pulsed: "Principalmente agudas.", continuous: "Principalmente subagudas e crônicas." },
];

export default function ModesPage() {
  return <>
    <header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas">
      <Container className="py-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">Comparação visual</p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-950">Ultrassom pulsado e contínuo</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-700">Veja como os modos diferem na emissão e no ciclo de trabalho e acesse o resumo de cada um.</p>
      </Container>
    </header>
    <Container className="py-8 sm:py-10">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
        <table className="w-full min-w-[42rem] border-collapse text-left">
          <thead className="bg-brand-900 text-white">
            <tr>
              <th scope="col" className="p-4 text-sm font-semibold">Aspecto</th>
              <th scope="col" className="p-4 text-sm font-semibold">Pulsado</th>
              <th scope="col" className="p-4 text-sm font-semibold">Contínuo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => <tr key={row.label} className="border-t border-slate-200 align-top odd:bg-white even:bg-slate-50">
              <th scope="row" className="p-4 text-sm font-semibold text-slate-900">{row.label}</th>
              <td className="p-4 text-sm leading-6 text-slate-700">{row.pulsed}</td>
              <td className="p-4 text-sm leading-6 text-slate-700">{row.continuous}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <aside className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-slate-800">
        As fases agudas, subagudas e crônicas foram associadas aos modos na proposta inicial do projeto. Essa relação é uma referência de concepção, não uma indicação clínica universal. A resposta depende também da frequência, intensidade, duração, área, tecidos, técnica e equipamento. O modo pulsado e o ultrassom pulsado de baixa intensidade (LIPUS) são conceitos diferentes.
      </aside>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link to="/artigos/pulsado" className="rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white hover:bg-brand-800">Resumo do modo pulsado</Link>
        <Link to="/artigos/continuo" className="rounded-xl border border-brand-600 bg-white px-5 py-3 font-semibold text-brand-800 hover:bg-brand-50">Resumo do modo contínuo</Link>
      </div>
    </Container>
  </>;
}
