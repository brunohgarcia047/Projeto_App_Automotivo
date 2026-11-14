"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirComando, exigirFrota, exigirPolicial } from "@/lib/sessao-frota";
import { clientePorDocumento, definirSenhaCliente, soDigitos } from "@/lib/acesso";
import { criarCliente } from "@/lib/repo";
import { obterTarefa } from "@/lib/frota";
import {
  acionarPane,
  alternarPolicial,
  ativarPolicial,
  atualizarContatoMecanico,
  encaminharParaLicitacao,
  entregarViatura,
  importarPoliciais,
  obterPolicialPorConvite,
  relatarProblemaPolicial,
  retirarViatura,
  type TipoProblema,
} from "@/lib/frota-pm";
import { ITENS_VISTORIA_FROTA } from "@/lib/frota-tipos";

function check(f: FormData): Record<string, boolean> {
  const c: Record<string, boolean> = {};
  for (const [k] of ITENS_VISTORIA_FROTA) c[k] = f.get(k) === "on";
  return c;
}

// O comando (sargento) cadastra; o policial recebe o convite, aceita criando a senha e passa a entrar
// pelo login de Cliente (CPF e senha). O perfil PM aparece como uma área extra dentro do perfil dele.
export async function ativarAcessoAction(formData: FormData) {
  const codigo = String(formData.get("codigo") ?? "").trim();
  const senha = String(formData.get("senha") ?? "");
  const confirma = String(formData.get("confirma") ?? "");
  const cpf = String(formData.get("cpf") ?? "").trim();
  const volta = (erro: string) => redirect(`/ativar?codigo=${encodeURIComponent(codigo)}&erro=${encodeURIComponent(erro)}`);
  const p = obterPolicialPorConvite(codigo);
  if (!p) volta("Convite inválido.");
  if (soDigitos(cpf).length < 11) volta("Informe o CPF completo.");
  if (p!.cpf && soDigitos(p!.cpf) !== soDigitos(cpf)) volta("O CPF não confere com o cadastro feito pelo comando.");
  if (senha !== confirma) volta("As senhas não conferem.");
  if (!ativarPolicial(codigo, senha, cpf)) volta("Convite já usado, perfil desativado ou senha com menos de 6 caracteres.");
  // Cria o perfil de cliente com o mesmo CPF (se ainda não existir) para o policial entrar pelo login de Cliente.
  const existente = clientePorDocumento(cpf);
  if (!existente) {
    const id = criarCliente({ nome: p!.nome, telefone: "", email: "", documento: cpf, cidade: "Blumenau" });
    definirSenhaCliente(id, senha);
  } else if (!existente.senha_hash) {
    definirSenhaCliente(existente.id, senha);
  }
  redirect("/?ativado=1");
}

const policialLogado = exigirPolicial;

export async function retirarViaturaAction(formData: FormData) {
  const p = await policialLogado();
  const r = retirarViatura({ policial: p, qr: String(formData.get("qr") ?? ""), checklist: check(formData), km: Number(formData.get("km")) || 0, observacoes: String(formData.get("observacoes") ?? "").trim() });
  if (!r.ok) redirect(`/policial?erro=${encodeURIComponent(r.erro ?? "Não foi possível retirar.")}`);
  revalidatePath("/policial");
  redirect("/policial?retirada=1");
}

export async function entregarViaturaAction(formData: FormData) {
  const p = await policialLogado();
  const r = entregarViatura({ policial: p, checklist: check(formData), km: Number(formData.get("km")) || 0, observacoes: String(formData.get("observacoes") ?? "").trim() });
  if (!r.ok) redirect(`/policial?erro=${encodeURIComponent(r.erro ?? "Não foi possível entregar.")}`);
  revalidatePath("/policial");
  redirect("/policial?entregue=1");
}

export async function relatarProblemaPolicialAction(formData: FormData) {
  const p = await policialLogado();
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!descricao) redirect("/policial?erro=Descreva+o+problema");
  const tipo = String(formData.get("tipo")) as TipoProblema;
  const r = relatarProblemaPolicial({ policial: p, tipo: ["barulho", "luz_painel", "pneu", "outros"].includes(tipo) ? tipo : "outros", descricao });
  if (!r.ok) redirect(`/policial?erro=${encodeURIComponent(r.erro ?? "Erro")}`);
  redirect("/policial?relato=1");
}

export async function paneAction(formData: FormData) {
  const p = await policialLogado();
  const r = acionarPane({ policial: p, lat: Number(formData.get("lat")) || -26.9194, lng: Number(formData.get("lng")) || -49.0661 });
  if (!r.ok) redirect(`/policial?erro=${encodeURIComponent(r.erro ?? "Erro")}`);
  redirect(`/policial?pane=${r.tarefaId}&contato=${encodeURIComponent(r.contato ?? "")}`);
}

// ---------- Comando ----------
export async function importarPoliciaisAction(formData: FormData) {
  const ctx = await exigirComando();
  const texto = String(formData.get("planilha") ?? "");
  const r = importarPoliciais(ctx.frota.id, texto);
  revalidatePath("/frota/policiais");
  const params = new URLSearchParams({ criados: String(r.criados.length), ignorados: r.ignorados.join(" | ") });
  redirect(`/frota/policiais?${params.toString()}`);
}

export async function alternarPolicialAction(formData: FormData) {
  const ctx = await exigirComando();
  alternarPolicial(Number(formData.get("policial_id")), ctx.frota.id);
  revalidatePath("/frota/policiais");
  redirect("/frota/policiais");
}

export async function salvarContatoMecanicoAction(formData: FormData) {
  const ctx = await exigirComando();
  const contato = String(formData.get("contato") ?? "").trim();
  if (contato) atualizarContatoMecanico(ctx.frota.id, contato);
  revalidatePath("/frota/comando");
  redirect("/frota/comando?contato=1");
}

// ---------- Mecânico do batalhão: encaminhar com diagnóstico completo para a licitação ----------
export async function encaminharLicitacaoAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "turno", permissao: "oficina" });
  const id = Number(formData.get("tarefa_id"));
  const t = obterTarefa(id);
  if (!t || t.frotista_id !== ctx.frota.id) redirect("/frota/fila");
  const diag = String(formData.get("diagnostico") ?? "").trim();
  if (!diag) redirect(`/frota/fila/${id}?erro=Escreva+o+diagnostico`);
  encaminharParaLicitacao(id, { diagnostico: diag, fotos: formData.get("fotos") === "on", video: formData.get("video") === "on", pecas: String(formData.get("pecas") ?? "").split(/\r?\n/) }, ctx.usuario.nome);
  revalidatePath("/frota/fila");
  redirect(`/frota/diagnostico/${id}`);
}
