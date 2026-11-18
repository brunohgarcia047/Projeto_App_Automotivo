"use client";

import { useState } from "react";
import { Cartao, classeInput } from "./ui";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Simuladores só de leitura: usam as regras que já estão salvas e não alteram nada.
export function SimuladorOS({ margemPeca, taxaApp, taxaIndicacao }: { margemPeca: number; taxaApp: number; taxaIndicacao: number }) {
  const [pecas, setPecas] = useState(200);
  const [horas, setHoras] = useState(2);
  const [valorHora, setValorHora] = useState(120);
  const [origem, setOrigem] = useState<"app" | "qr">("app");
  const margem = pecas * margemPeca;
  const maoDeObra = horas * valorHora;
  const subtotal = pecas + margem + maoDeObra;
  const taxa = origem === "qr" ? taxaIndicacao : taxaApp;
  const comissao = subtotal * taxa;
  const campo = (rotulo: string, v: number, set: (n: number) => void, step = 1) => (
    <label className="block text-sm"><span className="mb-1 block font-medium">{rotulo}</span><input type="number" min={0} step={step} value={v} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} className={classeInput} /></label>
  );
  return (
    <Cartao>
      <h2 className="mb-3 text-lg font-semibold">Simulador de OS</h2>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {campo("Peças (R$, custo)", pecas, setPecas, 10)}
        {campo("Horas de mão de obra", horas, setHoras, 0.5)}
        {campo("Valor da hora (R$)", valorHora, setValorHora, 5)}
        <label className="block text-sm"><span className="mb-1 block font-medium">Origem do cliente</span>
          <select value={origem} onChange={(e) => setOrigem(e.target.value as "app" | "qr")} className={classeInput}><option value="app">Cliente do app</option><option value="qr">Cliente da oficina</option></select>
        </label>
      </div>
      <div className="space-y-1.5 text-sm">
        <L l="Peças" v={moeda(pecas)} /><L l={`Margem da oficina (${(margemPeca * 100).toLocaleString("pt-BR")}%)`} v={moeda(margem)} /><L l="Mão de obra" v={moeda(maoDeObra)} />
        <L l="Subtotal (oficina recebe)" v={moeda(subtotal)} forte /><L l={`Taxa do app (${(taxa * 100).toLocaleString("pt-BR")}%)`} v={moeda(comissao)} />
        <div className="flex justify-between border-t-2 border-texto pt-2 font-bold"><span>Cliente paga</span><span>{moeda(subtotal + comissao)}</span></div>
      </div>
    </Cartao>
  );
}

export function SimuladorGuincho({ saida, porKm, noite, fimSemana, teto }: { saida: number; porKm: number; noite: number; fimSemana: number; teto: number }) {
  const [km, setKm] = useState(12);
  const [ehNoite, setEhNoite] = useState(false);
  const [ehFds, setEhFds] = useState(false);
  const base = saida + porKm * km * 2; // mesma conta do app: saída + ida e volta
  const multiplicador = Math.min(teto, 1 + (ehNoite ? noite : 0) + (ehFds ? fimSemana : 0));
  return (
    <Cartao>
      <h2 className="mb-3 text-lg font-semibold">Simulador de guincho</h2>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm"><span className="mb-1 block font-medium">Distância (km)</span><input type="number" min={0} value={km} onChange={(e) => setKm(Math.max(0, Number(e.target.value) || 0))} className={classeInput} /></label>
        <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={ehNoite} onChange={(e) => setEhNoite(e.target.checked)} className="h-4 w-4" /> Noturno</label>
        <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={ehFds} onChange={(e) => setEhFds(e.target.checked)} className="h-4 w-4" /> Fim de semana</label>
      </div>
      <div className="space-y-1.5 text-sm">
        <L l={`Saída + ${km} km × 2 × ${moeda(porKm)}`} v={moeda(base)} />
        <L l={`Multiplicador${1 + (ehNoite ? noite : 0) + (ehFds ? fimSemana : 0) > teto ? ` (limitado ao teto de ${teto.toLocaleString("pt-BR")}×)` : ""}`} v={`${multiplicador.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}×`} />
        <div className="flex justify-between border-t-2 border-texto pt-2 font-bold"><span>Valor ao cliente</span><span>{moeda(base * multiplicador)}</span></div>
      </div>
    </Cartao>
  );
}

function L({ l, v, forte }: { l: string; v: string; forte?: boolean }) {
  return <div className={`flex justify-between gap-3 ${forte ? "font-semibold" : ""}`}><span className="text-texto-suave">{l}</span><span>{v}</span></div>;
}
