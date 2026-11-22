// SAC: balão de mensagens para o administrador (clientes, prestadores e frotistas).
import { db } from "./db";
import { obterSessao } from "./sessao";
import { obterCliente, obterPrestador } from "./repo";
import { obterFrotista, obterUsuarioFrota } from "./frota";

import type { ConversaSac } from "./sac-tipos";
export interface QuemFala { perfil: string; id: number; nome: string; contato: string }

// Descobre quem está logado (cliente, prestador ou frotista) para preencher o nome e ligar a mensagem à conta.
export async function quemEstaLogado(): Promise<QuemFala | null> {
  const s = await obterSessao();
  if (!s || s.perfil === "admin") return null;
  try {
    if (s.perfil === "prestador") {
      const p = obterPrestador(s.id);
      return p ? { perfil: "prestador", id: p.id, nome: p.nome, contato: p.telefone ?? "" } : null;
    }
    if (s.perfil === "frota") {
      const u = obterUsuarioFrota(s.id);
      const f = u ? obterFrotista(u.frotista_id) : undefined;
      return u ? { perfil: "frota", id: u.id, nome: f ? `${u.nome} (${f.nome})` : u.nome, contato: "" } : null;
    }
    const c = obterCliente(s.id);
    return c ? { perfil: s.perfil, id: c.id, nome: c.nome, contato: c.telefone || c.email || "" } : null;
  } catch {
    return null;
  }
}

export function conversasDe(q: QuemFala | null): ConversaSac[] {
  if (!q) return [];
  return (db().prepare("SELECT id, mensagem, resposta, status, criado_em, respondida_em FROM sac_mensagens WHERE perfil = ? AND usuario_id = ? ORDER BY id DESC LIMIT 4").all(q.perfil, q.id) as unknown as ConversaSac[])
    .reverse().map((c) => ({ ...c })); // objetos simples: o banco devolve linhas especiais que o navegador não aceita
}

export function naoLidasDe(q: QuemFala | null): number {
  if (!q) return 0;
  return (db().prepare("SELECT COUNT(*) n FROM sac_mensagens WHERE perfil = ? AND usuario_id = ? AND nao_lida = 1").get(q.perfil, q.id) as { n: number }).n;
}

// Limite simples: 5 mensagens em 15 minutos por pessoa (conta ou endereço).
declare global { var __sacLimite: Map<string, number[]> | undefined }
const registro: Map<string, number[]> = (globalThis.__sacLimite ??= new Map());
export function excedeuLimite(chave: string): boolean {
  const agora = Date.now();
  const lista = (registro.get(chave) ?? []).filter((t) => agora - t < 15 * 60 * 1000);
  registro.set(chave, lista);
  return lista.length >= 5;
}
export function contarEnvio(chave: string) {
  registro.set(chave, [...(registro.get(chave) ?? []), Date.now()]);
}
