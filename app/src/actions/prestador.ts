"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import {
  adicionarItem,
  atualizarStatusOS,
  criarVistoria,
  obterOS,
  obterPeca,
  registrarKm,
  removerItem,
} from "@/lib/repo";
import type { GrupoItem, MotivoRecusa } from "@/lib/tipos";

async function osDoPrestador(osId: number) {
  const s = await exigirSessao("prestador");
  const os = obterOS(osId);
  if (!os || os.prestador_id !== s.id) redirect("/prestador");
  return os;
}

function voltar(osId: number): never {
  revalidatePath(`/prestador/os/${osId}`);
  revalidatePath("/prestador");
  redirect(`/prestador/os/${osId}`);
}

export async function confirmarOS(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "solicitada") voltar(osId);
  // Fluxo preventivo com serviço tabelado: já envia o orçamento com o tempo padrão.
  atualizarStatusOS(osId, os.tipo === "preventiva" && os.servico_id ? "orcamento_enviado" : "confirmada", {
    confirmado: true,
  });
  voltar(osId);
}

export async function recusarOS(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const motivo = String(formData.get("motivo") ?? "") as MotivoRecusa;
  const os = await osDoPrestador(osId);
  if (os.status !== "solicitada") voltar(osId);
  if (!["sem_horario", "orcamento_inconsistente", "nao_faz"].includes(motivo)) {
    redirect(`/prestador/os/${osId}?erro=Informe+o+motivo+da+recusa`);
  }
  atualizarStatusOS(osId, "recusada", { motivo_recusa: motivo });
  voltar(osId);
}

export async function registrarVistoriaEntrada(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const checklist: Record<string, boolean> = {};
  for (const item of ["pintura_ok", "pneus_ok", "vidros_ok", "luzes_ok", "interior_ok", "sem_avarias"]) {
    checklist[item] = formData.get(item) === "on";
  }
  const observacoes = String(formData.get("observacoes") ?? "").trim();
  criarVistoria({ veiculo_id: os.veiculo_id, tipo: "entrada", os_id: osId, checklist, observacoes });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(os.veiculo_id, km, "prestador");
  voltar(osId);
}

export async function adicionarPecaOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!["confirmada", "orcamento_recusado"].includes(os.status)) voltar(osId);
  const peca = obterPeca(Number(formData.get("peca_id")));
  if (!peca) voltar(osId);
  const quantidade = Math.max(1, Number(formData.get("quantidade")) || 1);
  const grupo = String(formData.get("grupo") ?? "defeito") as GrupoItem;
  adicionarItem({
    os_id: osId,
    tipo: "peca",
    descricao: peca.nome,
    grupo,
    quantidade,
    valor_unit: peca.preco,
    horas: 0,
    explicacao_padrao: String(formData.get("explicacao_padrao") ?? "").trim(),
    explicacao_mecanico: String(formData.get("explicacao_mecanico") ?? "").trim(),
  });
  voltar(osId);
}

export async function adicionarMaoDeObraOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!["confirmada", "orcamento_recusado"].includes(os.status)) voltar(osId);
  const descricao = String(formData.get("descricao") ?? "").trim();
  const horas = Number(formData.get("horas"));
  if (!descricao || !(horas > 0)) redirect(`/prestador/os/${osId}?erro=Informe+descricao+e+horas`);
  const grupo = String(formData.get("grupo") ?? "defeito") as GrupoItem;
  adicionarItem({
    os_id: osId,
    tipo: "mao_de_obra",
    descricao,
    grupo,
    quantidade: 1,
    valor_unit: 0,
    horas,
    explicacao_padrao: "",
    explicacao_mecanico: String(formData.get("explicacao_mecanico") ?? "").trim(),
  });
  voltar(osId);
}

export async function removerItemOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!["confirmada", "orcamento_recusado"].includes(os.status)) voltar(osId);
  removerItem(Number(formData.get("item_id")), osId);
  voltar(osId);
}

export async function enviarOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!["confirmada", "orcamento_recusado"].includes(os.status)) voltar(osId);
  if (os.itens.length === 0) redirect(`/prestador/os/${osId}?erro=Adicione+itens+antes+de+enviar`);
  atualizarStatusOS(osId, "orcamento_enviado");
  voltar(osId);
}

export async function iniciarServico(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "orcamento_aprovado") voltar(osId);
  atualizarStatusOS(osId, "em_andamento");
  voltar(osId);
}

export async function concluirServico(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "em_andamento") voltar(osId);
  const observacao = String(formData.get("observacao") ?? "").trim();
  criarVistoria({
    veiculo_id: os.veiculo_id,
    tipo: "saida",
    os_id: osId,
    checklist: { servico_concluido: true, foto_depois: formData.get("foto_depois") === "on" },
    observacoes: observacao,
  });
  atualizarStatusOS(osId, "concluida", { observacao_prestador: observacao });
  voltar(osId);
}
