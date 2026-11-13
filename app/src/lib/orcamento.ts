// Regras de orçamento (seções 6.1 e 6.3):
// Orçamento = peça (na linha escolhida) + margem da oficina sobre a peça
//           + mão de obra (valor/hora x tempo padrão)
//           + valores fechados (leilão reverso, promoções, serviços de preço fixo)
//           + taxa do app (cliente do app ou cliente trazido pela oficina)
// Os percentuais são CONFIGURAÇÃO editável pelo administrador (tela Regras e taxas).
import type { ItemOrcamento } from "./tipos";

// Valores carregados do banco em carregarConfig() (src/lib/repo.ts). Padrões aqui.
export const CONFIG_ORCAMENTO = {
  margemPecaOficina: 0.3,
  taxaAppCliente: 0.1,
  taxaAppIndicacaoOficina: 0.05,
  horasDiagnostico: 2,
  toleranciaAtrasoDias: 2,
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
  opcoes: { incluirRetificacao?: boolean; desconto?: number } = {}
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
  const subtotal = Math.max(0, pecas + margemPecas + maoDeObra + valoresFechados - (opcoes.desconto ?? 0));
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

// Preço final de uma peça para o cliente (com margem da oficina e taxa do app).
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

export function horasEntre(inicio: string | null, fim: string | null): number {
  if (!inicio) return 0;
  const a = new Date(inicio).getTime();
  const b = fim ? new Date(fim).getTime() : Date.now();
  return Math.max(0, (b - a) / 3600000);
}

export function formatarHoras(h: number): string {
  const horas = Math.floor(h);
  const min = Math.round((h - horas) * 60);
  return horas > 0 ? `${horas}h${min.toString().padStart(2, "0")}` : `${min} min`;
}
