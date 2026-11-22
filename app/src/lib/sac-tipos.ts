// Tipos e constantes do SAC que o navegador também usa (por isso ficam longe do código do servidor).
export const CATEGORIAS_SAC: Record<string, string> = {
  duvida: "Dúvida", problema: "Problema no app", pagamento: "Pagamento ou repasse", sugestao: "Sugestão", elogio: "Elogio",
};
export interface ResultadoSac { ok: boolean; mensagem: string }
export interface TrocaSac { autor: "cliente" | "admin"; texto: string; criado_em: string }
export interface ConversaSac { id: number; status: string; categoria: string; mensagem: string; criado_em: string; trocas: TrocaSac[] }
