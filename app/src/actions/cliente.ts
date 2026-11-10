"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import {
  criarAvaliacao,
  criarOS,
  criarVeiculo,
  criarVistoria,
  obterOS,
  obterVeiculo,
  registrarKm,
  atualizarStatusOS,
} from "@/lib/repo";

export async function cadastrarVeiculo(formData: FormData) {
  const s = await exigirSessao("cliente");
  const placa = String(formData.get("placa") ?? "").trim();
  const marca = String(formData.get("marca") ?? "").trim();
  const modelo = String(formData.get("modelo") ?? "").trim();
  const ano = Number(formData.get("ano"));
  const km = Number(formData.get("km"));
  if (!placa || !marca || !modelo || !ano) redirect("/cliente/veiculos/novo?erro=Preencha+todos+os+campos");
  const id = criarVeiculo({ cliente_id: s.id, placa, marca, modelo, ano, km_atual: km || 0 });
  redirect(`/cliente/veiculos/${id}?novo=1`);
}

export async function registrarKmVeiculo(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const km = Number(formData.get("km"));
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (km > 0) registrarKm(veiculoId, km, "cliente_foto");
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
}

const ITENS_VISTORIA_INICIAL = [
  "pintura_ok",
  "pneus_ok",
  "vidros_ok",
  "luzes_ok",
  "interior_ok",
  "sem_avarias",
] as const;

export async function registrarVistoriaInicial(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  const checklist: Record<string, boolean> = {};
  for (const item of ITENS_VISTORIA_INICIAL) checklist[item] = formData.get(item) === "on";
  const observacoes = String(formData.get("observacoes") ?? "").trim();
  criarVistoria({ veiculo_id: veiculoId, tipo: "inicial", os_id: null, checklist, observacoes });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(veiculoId, km, "vistoria");
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
}

export async function solicitarServico(formData: FormData) {
  const s = await exigirSessao("cliente");
  const prestadorId = Number(formData.get("prestador_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const servicoBruto = String(formData.get("servico_id") ?? "");
  const servicoId = servicoBruto ? Number(servicoBruto) : null;
  const tipo = (String(formData.get("tipo") ?? "preventiva") === "corretiva" ? "corretiva" : "preventiva") as
    | "preventiva"
    | "corretiva";
  const descricao = String(formData.get("descricao") ?? "").trim();
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const origem = formData.get("origem") === "qr" ? "qr" : "app";
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (!dataAgendada) redirect(`/cliente/prestadores/${prestadorId}?erro=Escolha+uma+data`);
  const id = criarOS({
    cliente_id: s.id,
    veiculo_id: veiculoId,
    prestador_id: prestadorId,
    servico_id: tipo === "preventiva" ? servicoId : null,
    tipo,
    descricao,
    data_agendada: dataAgendada,
    origem,
  });
  redirect(`/cliente/os/${id}?criada=1`);
}

export async function responderOrcamento(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const decisao = String(formData.get("decisao"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (os.status !== "orcamento_enviado") redirect(`/cliente/os/${osId}`);
  atualizarStatusOS(osId, decisao === "aprovar" ? "orcamento_aprovado" : "orcamento_recusado");
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

export async function cancelarOS(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (["solicitada", "confirmada"].includes(os.status)) atualizarStatusOS(osId, "cancelada");
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

export async function avaliarServico(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const nota = Number(formData.get("nota"));
  const comentario = String(formData.get("comentario") ?? "").trim();
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  // Só quem concluiu serviço pelo app pode avaliar, e uma vez só.
  if (os.status !== "concluida" || os.avaliacao) redirect(`/cliente/os/${osId}`);
  if (nota < 1 || nota > 5) redirect(`/cliente/os/${osId}?erro=Nota+invalida`);
  criarAvaliacao({ os_id: osId, prestador_id: os.prestador_id, cliente_id: s.id, nota, comentario });
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}
