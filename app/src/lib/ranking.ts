// Ranking dos prestadores (seção 6.4): avaliação, aceitação de OS, prazo, agenda atualizada,
// proximidade e orçamento. Pesos são configuração do administrador; o prestador nunca vê a fórmula.
export const PESOS_RANKING = {
  avaliacao: 50, // peso maior
  proximidade: 20,
  tempoResposta: 15,
  aceitacao: 10,
  preco: 5, // peso menor
  penalidadeAtraso: 5, // pontos descontados por OS concluída fora do prazo (até 20)
};

export const RAIO_PROXIMIDADE_KM = 30;

export interface EntradaRanking {
  mediaAvaliacao: number | null; // 1 a 5, null se sem avaliações
  distanciaKm: number; // menor distância entre casa e trabalho
  tempoRespostaMin: number;
  taxaAceitacao: number | null; // 0 a 1, null se sem pedidos
  valorHora: number;
  valorHoraMedioCategoria: number;
  novo: boolean;
  atrasos: number;
  agendaAberta: boolean;
}

export function pontuacaoRanking(e: EntradaRanking): number {
  // Prestador novo recebe posição neutra (nota 3,5 e aceitação 0,8).
  const aval = e.mediaAvaliacao ?? (e.novo ? 3.5 : 3.0);
  const pAval = ((aval - 1) / 4) * PESOS_RANKING.avaliacao;
  const pProx = Math.max(0, 1 - e.distanciaKm / RAIO_PROXIMIDADE_KM) * PESOS_RANKING.proximidade;
  const pResp = Math.max(0, 1 - e.tempoRespostaMin / 60) * PESOS_RANKING.tempoResposta * (e.agendaAberta ? 1 : 0.5);
  const pAceit = (e.taxaAceitacao ?? 0.8) * PESOS_RANKING.aceitacao;
  const razao = e.valorHoraMedioCategoria > 0 ? e.valorHora / e.valorHoraMedioCategoria : 1;
  const pPreco = Math.max(0, Math.min(1, 1.5 - razao)) * PESOS_RANKING.preco;
  const pAtraso = Math.min(20, e.atrasos * PESOS_RANKING.penalidadeAtraso);
  return Math.round(Math.max(0, pAval + pProx + pResp + pAceit + pPreco - pAtraso) * 10) / 10;
}

export function selosDoPrestador(e: { novo: boolean; mediaAvaliacao: number | null; totalAvaliacoes: number; concluidos: number; atrasados: number }): string[] {
  const selos: string[] = [];
  if (e.novo) selos.push("Novo no app");
  if (e.concluidos >= 2 && e.atrasados === 0) selos.push("Entrega no prazo");
  if (e.mediaAvaliacao !== null && e.mediaAvaliacao >= 4.5 && e.totalAvaliacoes >= 1) selos.push("Top avaliada");
  return selos;
}

// Fatores de 0 a 1 de cada critério, na mesma conta de pontuacaoRanking. Usado só pelo simulador de pesos do administrador.
export function fatoresRanking(e: EntradaRanking) {
  const aval = e.mediaAvaliacao ?? (e.novo ? 3.5 : 3.0);
  const razao = e.valorHoraMedioCategoria > 0 ? e.valorHora / e.valorHoraMedioCategoria : 1;
  return {
    aval: (aval - 1) / 4,
    prox: Math.max(0, 1 - e.distanciaKm / RAIO_PROXIMIDADE_KM),
    resp: Math.max(0, 1 - e.tempoRespostaMin / 60) * (e.agendaAberta ? 1 : 0.5),
    aceit: e.taxaAceitacao ?? 0.8,
    preco: Math.max(0, Math.min(1, 1.5 - razao)),
    atrasos: e.atrasos,
  };
}
