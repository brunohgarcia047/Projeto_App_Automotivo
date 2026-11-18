"use client";

import { useMemo, useState } from "react";
import { Cartao } from "./ui";

export interface LinhaRanking {
  id: number;
  nome: string;
  categoria: string;
  atual: number; // pontuação real hoje
  f: { aval: number; prox: number; resp: number; aceit: number; preco: number; atrasos: number }; // fatores de 0 a 1
}
type Pesos = { avaliacao: number; proximidade: number; tempoResposta: number; aceitacao: number; preco: number; penalidadeAtraso: number };

const ROTULOS: [keyof Pesos, string][] = [
  ["avaliacao", "Avaliação"], ["proximidade", "Proximidade"], ["tempoResposta", "Tempo de resposta"],
  ["aceitacao", "Aceitação de OS"], ["preco", "Preço por hora"], ["penalidadeAtraso", "Desconto por atraso"],
];

// Simulação: mexe nos pesos e vê a lista se reordenar. Não grava nada; as regras reais continuam as do app.
export function RankingSimulado({ linhas, pesosAtuais }: { linhas: LinhaRanking[]; pesosAtuais: Pesos }) {
  const [p, setP] = useState<Pesos>(pesosAtuais);
  const mudou = ROTULOS.some(([k]) => p[k] !== pesosAtuais[k]);

  const lista = useMemo(() => {
    const calc = (l: LinhaRanking) => {
      const bruto = l.f.aval * p.avaliacao + l.f.prox * p.proximidade + l.f.resp * p.tempoResposta + l.f.aceit * p.aceitacao + l.f.preco * p.preco;
      return Math.round(Math.max(0, bruto - Math.min(20, l.f.atrasos * p.penalidadeAtraso)) * 10) / 10;
    };
    const base = [...linhas].sort((a, b) => b.atual - a.atual).map((l, i) => [l.id, i + 1] as const);
    const posAtual = new Map(base);
    return linhas
      .map((l) => ({ ...l, sim: calc(l) }))
      .sort((a, b) => b.sim - a.sim)
      .map((l, i) => ({ ...l, pos: i + 1, delta: (posAtual.get(l.id) ?? i + 1) - (i + 1) }));
  }, [linhas, p]);

  return (
    <Cartao>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Simulador de pesos</h2>
        <button type="button" onClick={() => setP(pesosAtuais)} disabled={!mudou} className="rounded-xl border border-borda bg-superficie px-3 py-1 text-sm font-semibold shadow-sm hover:bg-superficie-2 disabled:opacity-40">Restaurar</button>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ROTULOS.map(([k, r]) => (
          <label key={k} className="block text-sm">
            <span className="mb-1 flex justify-between"><span className="font-medium">{r}</span><span className="font-semibold">{p[k]}</span></span>
            <input type="range" min={0} max={60} step={5} value={p[k]} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} className="w-full accent-[var(--cor-primaria)]" />
          </label>
        ))}
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">#</th><th className="py-1">Prestador</th><th className="py-1">Categoria</th><th className="py-1 text-right">Pontos atuais</th><th className="py-1 text-right">Pontos simulados</th><th className="py-1 text-right">Posição</th></tr></thead>
        <tbody className="divide-y divide-borda">
          {lista.map((l) => (
            <tr key={l.id}>
              <td className="py-2">{l.pos}</td>
              <td className="py-2 font-medium">{l.nome}</td>
              <td className="py-2 text-xs text-texto-suave">{l.categoria}</td>
              <td className="py-2 text-right">{l.atual}</td>
              <td className="py-2 text-right font-semibold">{l.sim}</td>
              <td className={`py-2 text-right text-xs font-semibold ${l.delta > 0 ? "text-emerald-700" : l.delta < 0 ? "text-red-600" : "text-texto-suave"}`}>{l.delta > 0 ? `▲ ${l.delta}` : l.delta < 0 ? `▼ ${-l.delta}` : "="}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Cartao>
  );
}
