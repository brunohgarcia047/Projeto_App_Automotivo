// Tabela do orçamento com os três grupos da OS e o resumo financeiro.
import { calcularOrcamento, moeda } from "@/lib/orcamento";
import { GRUPO_LABEL, type GrupoItem, type ItemOrcamento } from "@/lib/tipos";
import type { ReactNode } from "react";

export function TabelaOrcamento({
  itens,
  valorHora,
  origem,
  acaoItem,
}: {
  itens: ItemOrcamento[];
  valorHora: number;
  origem: "app" | "qr";
  acaoItem?: (item: ItemOrcamento) => ReactNode;
}) {
  const r = calcularOrcamento(itens, valorHora, origem);
  const grupos: GrupoItem[] = ["defeito", "recomendado", "opcional"];
  return (
    <div className="space-y-4">
      {grupos.map((g) => {
        const doGrupo = itens.filter((i) => i.grupo === g);
        if (doGrupo.length === 0) return null;
        return (
          <div key={g}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">{GRUPO_LABEL[g]}</div>
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {doGrupo.map((i) => (
                <li key={i.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                  <div>
                    <div>
                      {i.descricao}
                      {i.tipo === "peca" && <span className="text-zinc-500"> × {i.quantidade}</span>}
                      {i.tipo === "mao_de_obra" && <span className="text-zinc-500"> · {i.horas} h</span>}
                      {(i.explicacao_padrao || i.explicacao_mecanico) && <span className="text-blue-600"> *</span>}
                    </div>
                    {i.explicacao_padrao && <div className="text-xs text-zinc-500">* {i.explicacao_padrao}</div>}
                    {i.explicacao_mecanico && (
                      <div className="text-xs text-zinc-700">Mecânico: {i.explicacao_mecanico}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span>{i.tipo === "peca" ? moeda(i.quantidade * i.valor_unit) : moeda(i.horas * valorHora)}</span>
                    {acaoItem?.(i)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className="rounded-lg bg-zinc-50 p-3 text-sm">
        <Linha rotulo="Peças">{moeda(r.pecas)}</Linha>
        <Linha rotulo="Margem da oficina sobre peças (30%)">{moeda(r.margemPecas)}</Linha>
        <Linha rotulo={`Mão de obra (${r.horas} h × ${moeda(valorHora)})`}>{moeda(r.maoDeObra)}</Linha>
        <Linha rotulo="Subtotal">{moeda(r.subtotal)}</Linha>
        <Linha rotulo={`Taxa do app (${Math.round(r.taxaPercentual * 100)}%)`}>{moeda(r.taxaApp)}</Linha>
        <div className="mt-1 flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{moeda(r.total)}</span>
        </div>
      </div>
    </div>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex justify-between py-0.5 text-zinc-700">
      <span>{rotulo}</span>
      <span>{children}</span>
    </div>
  );
}
