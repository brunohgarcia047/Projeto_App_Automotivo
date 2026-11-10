// Regras de orçamento da especificação (seções 8 e 15):
// Orçamento = peça + margem da oficina sobre a peça (30%)
//           + mão de obra (valor/hora x tempo padrão)
//           + taxa do app (10% cliente do app, 5% cliente trazido pela oficina)
// Tudo aqui é CONFIGURAÇÃO, não código duplicado por categoria.
import type { ItemOrcamento } from "./tipos";

export const CONFIG_ORCAMENTO = {
  margemPecaOficina: 0.3,
  taxaAppCliente: 0.1,
  taxaAppIndicacaoOficina: 0.05,
};

export interface ResumoOrcamento {
  pecas: number;
  margemPecas: number;
  maoDeObra: number;
  subtotal: number;
  taxaPercentual: number;
  taxaApp: number;
  total: number;
  horas: number;
}

export function calcularOrcamento(
  itens: ItemOrcamento[],
  valorHora: number,
  origem: "app" | "qr"
): ResumoOrcamento {
  const pecas = itens
    .filter((i) => i.tipo === "peca")
    .reduce((s, i) => s + i.quantidade * i.valor_unit, 0);
  const horas = itens.filter((i) => i.tipo === "mao_de_obra").reduce((s, i) => s + i.horas, 0);
  const margemPecas = pecas * CONFIG_ORCAMENTO.margemPecaOficina;
  const maoDeObra = horas * valorHora;
  const subtotal = pecas + margemPecas + maoDeObra;
  const taxaPercentual =
    origem === "qr" ? CONFIG_ORCAMENTO.taxaAppIndicacaoOficina : CONFIG_ORCAMENTO.taxaAppCliente;
  const taxaApp = subtotal * taxaPercentual;
  return { pecas, margemPecas, maoDeObra, subtotal, taxaPercentual, taxaApp, total: subtotal + taxaApp, horas };
}

export function moeda(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dataBr(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}
