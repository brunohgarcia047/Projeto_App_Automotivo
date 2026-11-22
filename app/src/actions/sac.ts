"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { agora, db } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { contarEnvio, excedeuLimite, quemEstaLogado } from "@/lib/sac";
import { CATEGORIAS_SAC, type ResultadoSac } from "@/lib/sac-tipos";

const campo = (fd: FormData, nome: string, max: number) => String(fd.get(nome) ?? "").trim().slice(0, max);

// Balão SAC: qualquer pessoa (logada ou não) manda uma mensagem para o administrador.
export async function enviarSacAction(_anterior: ResultadoSac | null, fd: FormData): Promise<ResultadoSac> {
  if (campo(fd, "site", 100)) return { ok: true, mensagem: "Mensagem enviada." }; // campo-armadilha preenchido por robôs
  const q = await quemEstaLogado();
  const nome = (q?.nome ?? campo(fd, "nome", 80)).trim();
  const contato = q ? q.contato : campo(fd, "contato", 120);
  const mensagem = campo(fd, "mensagem", 1000);
  const categoria = CATEGORIAS_SAC[campo(fd, "categoria", 12)] ? campo(fd, "categoria", 12) : "duvida";
  const pagina = campo(fd, "pagina", 120).replace(/[^\w/\-?=&.%]/g, "");
  if (nome.length < 2) return { ok: false, mensagem: "Informe seu nome." };
  if (!q && contato.length < 5) return { ok: false, mensagem: "Informe um WhatsApp ou e-mail para a gente responder." };
  if (mensagem.length < 5) return { ok: false, mensagem: "Escreva a sua mensagem (pelo menos 5 letras)." };
  const h = await headers();
  const chave = q ? `${q.perfil}${q.id}` : (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (excedeuLimite(chave)) return { ok: false, mensagem: "Você enviou muitas mensagens seguidas. Aguarde alguns minutos." };
  const repetida = db().prepare("SELECT 1 x FROM sac_mensagens WHERE nome = ? AND mensagem = ? AND criado_em > ?").get(nome, mensagem, new Date(Date.now() - 3600_000).toISOString());
  if (repetida) return { ok: false, mensagem: "Você já enviou essa mensagem. Vamos responder em breve." };
  contarEnvio(chave);
  db().prepare("INSERT INTO sac_mensagens (perfil, usuario_id, nome, contato, categoria, mensagem, pagina, criado_em) VALUES (?,?,?,?,?,?,?,?)")
    .run(q?.perfil ?? "visitante", q?.id ?? null, nome, contato, categoria, mensagem, pagina, agora());
  return { ok: true, mensagem: "Recebemos a sua mensagem! Vamos responder o mais rápido possível." };
}

// Quando a pessoa abre o balão, as respostas deixam de contar como novas.
export async function marcarSacLidasAction() {
  const q = await quemEstaLogado();
  if (q) db().prepare("UPDATE sac_mensagens SET nao_lida = 0 WHERE perfil = ? AND usuario_id = ?").run(q.perfil, q.id);
}

// ---------- Administrador
export async function responderSacAction(fd: FormData) {
  await exigirSessao("admin");
  const resposta = campo(fd, "resposta", 1000);
  if (resposta.length < 2) redirect("/admin/mensagens?erro=Escreva+a+resposta");
  db().prepare("UPDATE sac_mensagens SET resposta = ?, status = 'respondida', respondida_em = ?, nao_lida = 1 WHERE id = ?").run(resposta, agora(), Number(fd.get("id")));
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
