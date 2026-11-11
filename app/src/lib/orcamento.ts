// Regras de orçamento da especificação (seções 8, 15 e 29):
// Orçamento = peça (na linha escolhida) + margem da oficina sobre a peça (30%)
//           + mão de obra (valor/hora x tempo padrão)
//           + valores fechados (leilão reverso, serviços de preço fixo)
//           + taxa do app (10% cliente do app, 5% cliente trazido pela oficina)
// Tudo aqui é CONFIGURAÇÃO, não código duplicado por categoria.
import type { ItemOrcamento } from "./tipos";

export const CONFIG_ORCAMENTO = {
  margemPecaOficina: 0.3,
  taxaAppCliente: 0.1,
  taxaAppIndicacaoOficina: 0.05,
  horasDiagnostico: 2, // seção 30: diagnóstico de verdade cobra tempo padrão de 2 h
  toleranciaAtrasoDias: 2, // seção 26: tolerância sobre o prazo da própria oficina
};

export interface ResumoOrcamento {
  pecas: number;
  margemPecas: number;
  maoDeObra: number;
  valoresFechados: number;
  subtotal: number;
  taxaPercentual: number;
  taxaApp: number;
  total: number;
  horas: number;
}

export function calcularOrcamento(
  itens: ItemOrcamento[],
  valorHora: number,
  origem: "app" | "qr",
  opcoes: { incluirRetificacao?: boolean } = {}
): ResumoOrcamento {
  const considerados = opcoes.incluirRetificacao === false ? itens.filter((i) => !i.retificacao) : itens;
  const pecas = considerados
    .filter((i) => i.tipo === "peca")
    .reduce((s, i) => s + i.quantidade * i.valor_unit, 0);
  const horas = considerados.filter((i) => i.tipo === "mao_de_obra").reduce((s, i) => s + i.horas, 0);
  const valoresFechados = considerados
    .filter((i) => i.tipo === "valor_fechado")
    .reduce((s, i) => s + i.quantidade * i.valor_unit, 0);
  const margemPecas = pecas * CONFIG_ORCAMENTO.margemPecaOficina;
  const maoDeObra = horas * valorHora;
  const subtotal = pecas + margemPecas + maoDeObra + valoresFechados;
  const taxaPercentual =
    origem === "qr" ? CONFIG_ORCAMENTO.taxaAppIndicacaoOficina : CONFIG_ORCAMENTO.taxaAppCliente;
  const taxaApp = subtotal * taxaPercentual;
  return {
    pecas,
    margemPecas,
    maoDeObra,
    valoresFechados,
    subtotal,
    taxaPercentual,
    taxaApp,
    total: subtotal + taxaApp,
    horas,
  };
}

// Preço final de uma peça para o cliente (com margem da oficina e taxa do app), como na seção 29.
export function precoPecaCliente(preco: number, origem: "app" | "qr" = "app"): number {
  const taxa = origem === "qr" ? CONFIG_ORCAMENTO.taxaAppIndicacaoOficina : CONFIG_ORCAMENTO.taxaAppCliente;
  return preco * (1 + CONFIG_ORCAMENTO.margemPecaOficina) * (1 + taxa);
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

export function dataHoraBr(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR");
}

export function somarDias(iso: string, dias: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
