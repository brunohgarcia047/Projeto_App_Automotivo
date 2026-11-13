// Tabela do orçamento com os três grupos da OS, linhas de peça, retificação e o resumo financeiro.
import { calcularOrcamento, moeda } from "@/lib/orcamento";
import { GRUPO_LABEL, LINHAS_PECA, type GrupoItem, type ItemOrcamento } from "@/lib/tipos";
import type { ReactNode } from "react";

export function TabelaOrcamento({
  itens,
  valorHora,
  origem,
  acaoItem,
  mostrarRetificacao = true,
  desconto = 0,
}: {
  itens: ItemOrcamento[];
  valorHora: number;
  origem: "app" | "qr";
  acaoItem?: (item: ItemOrcamento) => ReactNode;
  mostrarRetificacao?: boolean;
  desconto?: number;
}) {
  const aprovados = itens.filter((i) => !i.retificacao);
  const emRetificacao = itens.filter((i) => i.retificacao === 1);
  const rAprovado = calcularOrcamento(aprovados, valorHora, origem, { desconto });
  const rTotal = calcularOrcamento(itens, valorHora, origem, { desconto });
  const grupos: GrupoItem[] = ["defeito", "recomendado", "opcional"];

  const valorItem = (i: ItemOrcamento) =>
    i.tipo === "mao_de_obra" ? i.horas * valorHora : i.quantidade * i.valor_unit;

  const linhaItem = (i: ItemOrcamento) => (
    <li key={i.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
      <div>
        <div>
          {i.descricao}
          {i.tipo === "peca" && <span className="text-texto-suave"> × {i.quantidade}</span>}
          {i.tipo === "mao_de_obra" && <span className="text-texto-suave"> · {i.horas} h</span>}
          {(i.explicacao_padrao || i.explicacao_mecanico || (i.seguranca && i.linha === "economica")) && (
            <span className="text-primaria"> *</span>
          )}
        </div>
        <div className="flex flex-wrap gap-x-3 text-xs text-texto-suave">
          {i.linha && <span>{LINHAS_PECA[i.linha].nome}</span>}
          {i.garantia_meses > 0 && <span>garantia {i.garantia_meses} meses</span>}
          {i.encomendada === 1 && <span className="text-emerald-400">pedida ao lojista / baixada do estoque</span>}
        </div>
        {i.seguranca === 1 && i.linha === "economica" && (
          <div className="text-xs text-amber-400">
            * Item de segurança com linha econômica: a oficina recomenda avaliar primeira linha ou original.
          </div>
        )}
        {i.explicacao_padrao && <div className="text-xs text-texto-suave">* {i.explicacao_padrao}</div>}
        {i.explicacao_mecanico && <div className="text-xs text-texto">Mecânico: {i.explicacao_mecanico}</div>}
        {i.retificacao === 1 && (
          <div className="mt-1 rounded bg-amber-400/15 px-2 py-1 text-xs text-amber-300">
            Retificação: {i.justificativa} · Prova: {i.prova}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span>{moeda(valorItem(i))}</span>
        {acaoItem?.(i)}
      </div>
    </li>
  );

  return (
    <div className="space-y-4">
      {grupos.map((g) => {
        const doGrupo = aprovados.filter((i) => i.grupo === g);
        if (doGrupo.length === 0) return null;
        return (
          <div key={g}>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-texto-suave">{GRUPO_LABEL[g]}</div>
            <ul className="divide-y divide-borda rounded-lg border border-borda">{doGrupo.map(linhaItem)}</ul>
          </div>
        );
      })}

      {mostrarRetificacao && emRetificacao.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-400">
            Retificação aguardando aprovação do cliente
          </div>
          <ul className="divide-y divide-amber-400/30 rounded-lg border border-amber-400/60 bg-amber-400/5">
            {emRetificacao.map(linhaItem)}
          </ul>
        </div>
      )}

      <div className="rounded-lg bg-superficie-2 p-3 text-sm">
        <Linha rotulo="Peças (autopeça parceira)">{moeda(rTotal.pecas)}</Linha>
        <Linha rotulo={`Margem da oficina sobre peças (${Math.round((rTotal.pecas ? rTotal.margemPecas / rTotal.pecas : 0.3) * 100)}%)`}>{moeda(rTotal.margemPecas)}</Linha>
        <Linha rotulo={`Mão de obra (${rTotal.horas} h × ${moeda(valorHora)})`}>{moeda(rTotal.maoDeObra)}</Linha>
        {rTotal.valoresFechados > 0 && <Linha rotulo="Valores fechados">{moeda(rTotal.valoresFechados)}</Linha>}
        {desconto > 0 && <Linha rotulo="Desconto da promoção">- {moeda(desconto)}</Linha>}
        <Linha rotulo="Subtotal">{moeda(rTotal.subtotal)}</Linha>
        <Linha rotulo={`Taxa do app (${Math.round(rTotal.taxaPercentual * 100)}%)`}>{moeda(rTotal.taxaApp)}</Linha>
        <div className="mt-1 flex justify-between border-t border-borda pt-2 text-base font-semibold">
          <span>Total {emRetificacao.length > 0 ? "com a retificação" : ""}</span>
          <span>{moeda(rTotal.total)}</span>
        </div>
        {emRetificacao.length > 0 && (
          <div className="flex justify-between text-xs text-texto-suave">
            <span>Total já aprovado: {moeda(rAprovado.total)}</span>
            <span>Diferença: {moeda(rTotal.total - rAprovado.total)}</span>
          </div>
        )}
        <p className="mt-2 text-xs text-texto-suave">
          Valores são estimativa calculada pelo app. A escolha técnica da peça, o diagnóstico e a garantia são
          responsabilidade da oficina perante o cliente.
        </p>
      </div>
    </div>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex justify-between py-0.5 text-texto">
      <span>{rotulo}</span>
      <span>{children}</span>
    </div>
  );
}
