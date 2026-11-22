"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { agora, db } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { contarEnvio, dela, excedeuLimite, garantirToken, quemFala, umaConversaDela } from "@/lib/sac";
import { CATEGORIAS_SAC, type ResultadoSac } from "@/lib/sac-tipos";

const campo = (fd: FormData, nome: string, max: number) => String(fd.get(nome) ?? "").trim().slice(0, max);

// Balão SAC: qualquer pessoa (logada ou não) conversa com o administrador, dentro do app.
// Com o campo "conversa" é uma nova mensagem numa conversa existente (só vale se for da própria pessoa); sem ele, um assunto novo.
export async function enviarSacAction(_anterior: ResultadoSac | null, fd: FormData): Promise<ResultadoSac> {
  if (campo(fd, "site", 100)) return { ok: true, mensagem: "Mensagem enviada." }; // campo-armadilha preenchido por robôs
  const q = await quemFala();
  const mensagem = campo(fd, "mensagem", 1000);
  if (mensagem.length < 2) return { ok: false, mensagem: "Escreva a sua mensagem." };
  const h = await headers();
  const chave = q.id !== null ? `${q.perfil}${q.id}` : (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (excedeuLimite(chave)) return { ok: false, mensagem: "Você enviou muitas mensagens seguidas. Aguarde alguns minutos." };
  const agoraISO = agora();

  const conversaId = Number(fd.get("conversa") ?? 0);
  if (conversaId) {
    const c = umaConversaDela(q, conversaId);
    if (!c) return { ok: false, mensagem: "Não encontrei essa conversa. Comece um assunto novo." };
    const repetida = db().prepare("SELECT 1 x FROM sac_trocas WHERE sac_id = ? AND autor = 'cliente' AND texto = ? AND criado_em > ?").get(c.id, mensagem, new Date(Date.now() - 60_000).toISOString());
    if (repetida) return { ok: false, mensagem: "Você já enviou essa mensagem." };
    contarEnvio(chave);
    db().prepare("INSERT INTO sac_trocas (sac_id, autor, texto, criado_em) VALUES (?, 'cliente', ?, ?)").run(c.id, mensagem, agoraISO);
    db().prepare("UPDATE sac_mensagens SET status = 'nova', nao_lida = 0, atualizado_em = ? WHERE id = ?").run(agoraISO, c.id);
    revalidatePath("/", "layout");
    return { ok: true, mensagem: "Mensagem enviada." };
  }

  const nome = (q.nome ?? campo(fd, "nome", 80)).trim();
  const contato = q.id !== null ? q.contato : campo(fd, "contato", 120);
  const categoria = CATEGORIAS_SAC[campo(fd, "categoria", 12)] ? campo(fd, "categoria", 12) : "duvida";
  const pagina = campo(fd, "pagina", 120).replace(/[^\w/\-?=&.%]/g, "");
  if (nome.length < 2) return { ok: false, mensagem: "Informe seu nome." };
  if (q.id === null && contato.length < 5) return { ok: false, mensagem: "Informe um WhatsApp ou e-mail para a gente poder falar com você." };
  if (mensagem.length < 5) return { ok: false, mensagem: "Escreva a sua mensagem (pelo menos 5 letras)." };
  const repetida = db().prepare("SELECT 1 x FROM sac_mensagens WHERE nome = ? AND mensagem = ? AND criado_em > ?").get(nome, mensagem, new Date(Date.now() - 3600_000).toISOString());
  if (repetida) return { ok: false, mensagem: "Você já enviou essa mensagem. Vamos responder em breve." };
  contarEnvio(chave);
  const token = q.id === null ? await garantirToken(q) : q.token;
  db().prepare("INSERT INTO sac_mensagens (perfil, usuario_id, token, nome, contato, categoria, mensagem, pagina, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .run(q.perfil, q.id, token, nome, contato, categoria, mensagem, pagina, agoraISO, agoraISO);
  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Recebemos a sua mensagem! Vamos responder por aqui mesmo." };
}

// Quando a pessoa abre o balão, as respostas deixam de contar como novas.
export async function marcarSacLidasAction() {
  const q = await quemFala();
  const { sql, params } = dela(q);
  db().prepare(`UPDATE sac_mensagens SET nao_lida = 0 WHERE ${sql}`).run(...params);
}

// ---------- Administrador
export async function responderSacAction(fd: FormData) {
  await exigirSessao("admin");
  const resposta = campo(fd, "resposta", 1000);
  const id = Number(fd.get("id"));
  if (resposta.length < 2) redirect("/admin/mensagens?erro=Escreva+a+resposta");
  if (!db().prepare("SELECT 1 x FROM sac_mensagens WHERE id = ?").get(id)) redirect("/admin/mensagens?erro=Conversa+n%C3%A3o+encontrada");
  const agoraISO = agora();
  db().prepare("INSERT INTO sac_trocas (sac_id, autor, texto, criado_em) VALUES (?, 'admin', ?, ?)").run(id, resposta, agoraISO);
  db().prepare("UPDATE sac_mensagens SET status = 'respondida', nao_lida = 1, atualizado_em = ? WHERE id = ?").run(agoraISO, id);
  revalidatePath("/admin/mensagens");
  redirect("/admin/mensagens?ok=Resposta+enviada");
}

export async function resolverSacAction(fd: FormData) {
  await exigirSessao("admin");
  db().prepare("UPDATE sac_mensagens SET status = 'resolvida' WHERE id = ?").run(Number(fd.get("id")));
  revalidatePath("/admin/mensagens");
  redirect("/admin/mensagens?ok=Marcada+como+resolvida");
}

export async function apagarSacAction(fd: FormData) {
  await exigirSessao("admin");
  db().prepare("DELETE FROM sac_mensagens WHERE id = ?").run(Number(fd.get("id")));
  revalidatePath("/admin/mensagens");
  redirect("/admin/mensagens?ok=Mensagem+apagada");
}
