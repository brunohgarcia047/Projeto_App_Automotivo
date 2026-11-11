// Ranking dos prestadores (seção de ranking da spec + seção 26: atraso pesa no ranking).
// Pesos são configuração; o prestador nunca vê a fórmula.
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
  distanciaKm: number;
  tempoRespostaMin: number;
  taxaAceitacao: number | null; // 0 a 1, null se sem pedidos
  valorHora: number;
  valorHoraMedioCategoria: number;
  novo: boolean;
  atrasos: number;
}

export function pontuacaoRanking(e: EntradaRanking): number {
  // Prestador novo recebe posição neutra (nota 3,5 e aceitação 0,8).
  const aval = e.mediaAvaliacao ?? (e.novo ? 3.5 : 3.0);
  const pAval = ((aval - 1) / 4) * PESOS_RANKING.avaliacao;
  const pProx = Math.max(0, 1 - e.distanciaKm / RAIO_PROXIMIDADE_KM) * PESOS_RANKING.proximidade;
  const pResp = Math.max(0, 1 - e.tempoRespostaMin / 60) * PESOS_RANKING.tempoResposta;
  const pAceit = (e.taxaAceitacao ?? 0.8) * PESOS_RANKING.aceitacao;
  const razao = e.valorHoraMedioCategoria > 0 ? e.valorHora / e.valorHoraMedioCategoria : 1;
  const pPreco = Math.max(0, Math.min(1, 1.5 - razao)) * PESOS_RANKING.preco;
  const pAtraso = Math.min(20, e.atrasos * PESOS_RANKING.penalidadeAtraso);
  return Math.round(Math.max(0, pAval + pProx + pResp + pAceit + pPreco - pAtraso) * 10) / 10;
}
