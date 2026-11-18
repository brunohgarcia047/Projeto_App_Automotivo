// Formatadores comuns (sem acesso a banco, servem para telas de servidor e de navegador).
export const DIA_MS = 86400000;

export function moeda(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Fração em porcentagem: 0,125 vira "12,5%".
export function pct(v: number, casas = 1): string {
  return `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: casas })}%`;
}

// Dias (com fração) desde uma data ISO. Nunca negativo.
export function diasDesde(iso: string): number {
  return Math.max(0, (Date.now() - new Date(iso).getTime()) / DIA_MS);
}

// Texto curto da idade: "hoje", "há 1 dia", "há 3 dias".
export function idadeEmTexto(dias: number): string {
  return dias < 1 ? "hoje" : dias < 2 ? "há 1 dia" : `há ${Math.floor(dias)} dias`;
}
