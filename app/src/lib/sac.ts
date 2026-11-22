// SAC: conversa entre clientes, prestadores, frotistas (ou visitantes) e o administrador, dentro do app.
import { cookies, headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "./db";
import { obterSessao } from "./sessao";
import { obterCliente, obterPrestador } from "./repo";
import { obterFrotista, obterUsuarioFrota } from "./frota";
import type { ConversaSac, TrocaSac } from "./sac-tipos";

export interface QuemFala { perfil: string; id: number | null; token: string; nome: string | null; contato: string }

const NOME_COOKIE = "sac_token";

// Descobre quem fala: conta logada (cliente, prestador, frotista) ou visitante (reconhecido pelo aparelho, via cookie).
export async function quemFala(): Promise<QuemFala> {
  const bruto = (await cookies()).get(NOME_COOKIE)?.value ?? "";
  const token = /^[a-f0-9]{32}$/.test(bruto) ? bruto : "";
  const visitante: QuemFala = { perfil: "visitante", id: null, token, nome: null, contato: "" };
  const s = await obterSessao();
  if (!s || s.perfil === "admin") return visitante;
  try {
    if (s.perfil === "prestador") {
      const p = obterPrestador(s.id);
      return p ? { perfil: "prestador", id: p.id, token, nome: p.nome, contato: p.telefone ?? "" } : visitante;
    }
    if (s.perfil === "frota") {
      const u = obterUsuarioFrota(s.id);
      const f = u ? obterFrotista(u.frotista_id) : undefined;
      return u ? { perfil: "frota", id: u.id, token, nome: f ? `${u.nome} (${f.nome})` : u.nome, contato: "" } : visitante;
    }
    const c = obterCliente(s.id);
    return c ? { perfil: s.perfil, id: c.id, token, nome: c.nome, contato: c.telefone || c.email || "" } : visitante;
  } catch {
    return visitante;
  }
}

// Dá um código novo ao aparelho do visitante (HttpOnly, 90 dias; Secure quando o acesso é por https).
export async function garantirToken(q: QuemFala): Promise<string> {
  if (q.token) return q.token;
  const novo = randomBytes(16).toString("hex");
  const seguro = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(NOME_COOKIE, novo, { path: "/", httpOnly: true, sameSite: "lax", secure: seguro, maxAge: 60 * 60 * 24 * 90 });
  return novo;
}

// Condição de SQL que seleciona só as conversas desta pessoa.
export function dela(q: QuemFala): { sql: string; params: (string | number)[] } {
  if (q.id !== null) return { sql: "perfil = ? AND usuario_id = ?", params: [q.perfil, q.id] };
  if (q.token) return { sql: "usuario_id IS NULL AND token = ?", params: [q.token] };
  return { sql: "0 = 1", params: [] };
}

export function conversasDe(q: QuemFala, limite = 3): ConversaSac[] {
  const { sql, params } = dela(q);
  const cab = (db().prepare(`SELECT id, status, categoria, mensagem, criado_em FROM sac_mensagens WHERE ${sql} ORDER BY atualizado_em DESC LIMIT ?`)
    .all(...params, limite) as unknown as Omit<ConversaSac, "trocas">[]).reverse();
  return cab.map((c) => ({
    ...c, // objetos simples: o banco devolve linhas especiais que o navegador não aceita
    trocas: (db().prepare("SELECT autor, texto, criado_em FROM sac_trocas WHERE sac_id = ? ORDER BY id").all(c.id) as unknown as TrocaSac[]).map((t) => ({ ...t })),
  }));
}

export function naoLidasDe(q: QuemFala): number {
  const { sql, params } = dela(q);
  return (db().prepare(`SELECT COUNT(*) n FROM sac_mensagens WHERE ${sql} AND nao_lida = 1`).get(...params) as { n: number }).n;
}

export function umaConversaDela(q: QuemFala, id: number) {
  const { sql, params } = dela(q);
  return db().prepare(`SELECT id, status FROM sac_mensagens WHERE id = ? AND ${sql}`).get(id, ...params) as { id: number; status: string } | undefined;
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
