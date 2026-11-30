import { useState } from "react";
import Container from "../components/ui/Container";

const checks = [
  { title: "Avaliação da pessoa e da região", items: ["Gestação descartada e áreas reprodutivas evitadas", "Ausência de marca-passo ou implantes eletrônicos", "Sem metais, próteses ou DIU na região tratada", "Sem tumores, infecções ativas ou trombose (TVP)", "Fora de olhos, ouvidos, coração, cabeça e pescoço/tireoide", "Sem fraturas recentes ou epífises de crescimento em crianças", "Pele íntegra, sem feridas abertas", "Sensibilidade térmica testada e preservada"] },
  { title: "Equipamento", items: ["Calibração periódica em dia", "Cabeçote e cabos sem rachaduras ou danos", "Transdutor higienizado com álcool 70%"] },
  { title: "Preparo e acoplamento", items: ["Pele limpa e sem óleos ou excesso de pelos", "Gel condutor à base de água aplicado em boa quantidade", "Cabeçote apoiado na pele antes de iniciar a emissão"] },
];

export default function SafetyPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const total = checks.reduce((n, group) => n + group.items.length, 0);
  const completed = Object.values(checked).filter(Boolean).length;
  return <><header className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-canvas"><Container className="py-10 sm:py-14"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">Antes de iniciar</p><h1 className="mt-3 text-4xl font-semibold text-slate-950">Checklist de segurança</h1><p className="mt-4 max-w-3xl text-lg leading-8 text-slate-700">Lista transcrita e organizada a partir do material enviado. Marque os itens durante a revisão.</p></Container></header><Container className="max-w-4xl py-8"><p aria-live="polite" className="mb-6 rounded-xl bg-brand-50 px-4 py-3 font-semibold text-brand-900">{completed} de {total} itens conferidos</p><div className="space-y-6">{checks.map(group => <fieldset key={group.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7"><legend className="px-2 text-xl font-semibold text-slate-950">{group.title}</legend><div className="mt-2 space-y-3">{group.items.map(item => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-slate-50"><input type="checkbox" checked={Boolean(checked[item])} onChange={event => setChecked(current => ({ ...current, [item]: event.target.checked }))} className="mt-1 h-5 w-5 accent-[var(--color-brand-700)]" /><span className="leading-7 text-slate-800">{item}</span></label>)}</div></fieldset>)}</div><aside className="mt-7 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-slate-800"><strong>Atenção:</strong> este checklist é um apoio educativo baseado no documento recebido. Não substitui avaliação individual, protocolos atualizados nem o manual do equipamento. A decisão clínica cabe ao profissional habilitado.</aside></Container></>;
}
