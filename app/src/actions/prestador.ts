"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import {
  adicionarItem,
  adicionarItemDePeca,
  adicionarItemMaoDeObra,
  adicionarServicoPersonalizado,
  atualizarCategoriaPersonalizada,
  atualizarStatusOS,
  criarCategoriaPersonalizada,
  criarProposta,
  criarVistoria,
  itemDiagnostico,
  obterCategoriaPersonalizada,
  obterChamada,
  obterOS,
  obterPeca,
  registrarEntradaVeiculo,
  registrarKm,
  removerItem,
} from "@/lib/repo";
import type { GrupoItem, MotivoRecusa, TipoPreco } from "@/lib/tipos";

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

// Seção 30, passo 4: o mecânico aceita o orçamento confirmando peças e serviço.
export async function confirmarOS(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "solicitada") voltar(osId);
  // Serviço de catálogo: cliente já viu e escolheu o valor; com o ok do mecânico fica aprovado e aguarda a entrada.
  // Corretiva / avaliação presencial: confirma a agenda e o orçamento é montado depois do diagnóstico.
  const temOrcamento = os.itens.length > 0 && os.tipo === "preventiva";
  atualizarStatusOS(osId, temOrcamento ? "orcamento_aprovado" : "confirmada", { confirmado: true });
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

const ITENS_VISTORIA = ["frente_ok", "tras_ok", "lado_esq_ok", "lado_dir_ok", "interior_ok", "painel_ok"] as const;

// Seção 30, passo 3: o mecânico faz a própria vistoria (quatro lados e painel).
export async function registrarVistoriaEntrada(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const checklist: Record<string, boolean> = {};
  for (const item of ITENS_VISTORIA) checklist[item] = formData.get(item) === "on";
  criarVistoria({
    veiculo_id: os.veiculo_id,
    tipo: "entrada_mecanico",
    os_id: osId,
    autor: "prestador",
    checklist,
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(os.veiculo_id, km, "prestador");
  voltar(osId);
}

// Seção 30, passos 5 e 6: entrada do veículo retém o pagamento e encomenda as peças.
export async function registrarEntrada(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "orcamento_aprovado") voltar(osId);
  if (!os.vistorias.some((v) => v.tipo === "entrada_mecanico")) {
    redirect(`/prestador/os/${osId}?erro=Faca+a+vistoria+de+entrada+antes+de+registrar+a+entrada`);
  }
  const prazoDias = Number(formData.get("prazo_dias")) || 1;
  registrarEntradaVeiculo(osId, prazoDias);
  voltar(osId);
}

function podeEditar(status: string) {
  return ["confirmada", "orcamento_recusado"].includes(status);
}

export async function adicionarPecaOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!podeEditar(os.status)) voltar(osId);
  const peca = obterPeca(Number(formData.get("peca_id")));
  if (!peca) voltar(osId);
  const quantidade = Math.max(1, Number(formData.get("quantidade")) || 1);
  const grupo = String(formData.get("grupo") ?? "defeito") as GrupoItem;
  adicionarItemDePeca(
    osId,
    peca,
    quantidade,
    grupo,
    String(formData.get("explicacao_padrao") ?? "").trim(),
    String(formData.get("explicacao_mecanico") ?? "").trim()
  );
  voltar(osId);
}

export async function adicionarMaoDeObraOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!podeEditar(os.status)) voltar(osId);
  const descricao = String(formData.get("descricao") ?? "").trim();
  const horas = Number(formData.get("horas"));
  if (!descricao || !(horas > 0)) redirect(`/prestador/os/${osId}?erro=Informe+descricao+e+horas`);
  const grupo = String(formData.get("grupo") ?? "defeito") as GrupoItem;
  adicionarItemMaoDeObra(osId, descricao, grupo, horas, String(formData.get("explicacao_mecanico") ?? "").trim());
  voltar(osId);
}

export async function removerItemOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!podeEditar(os.status)) voltar(osId);
  removerItem(Number(formData.get("item_id")), osId);
  voltar(osId);
}

export async function enviarOrcamento(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (!podeEditar(os.status)) voltar(osId);
  if (os.itens.length === 0) redirect(`/prestador/os/${osId}?erro=Adicione+itens+antes+de+enviar`);
  atualizarStatusOS(osId, "orcamento_enviado");
  voltar(osId);
}

// Seção 30: retificação da OS com prova. Correção simples (sem cobrança de diagnóstico) ou diagnóstico de verdade (2 h).
export async function abrirRetificacao(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "em_andamento") voltar(osId);
  const tipo = String(formData.get("tipo_retificacao") ?? "correcao_simples");
  const justificativa = String(formData.get("justificativa") ?? "").trim();
  const prova = String(formData.get("prova") ?? "").trim();
  if (!justificativa || !prova) redirect(`/prestador/os/${osId}?erro=Retificacao+exige+justificativa+e+prova`);
  const pecaId = Number(formData.get("peca_id"));
  const peca = pecaId ? obterPeca(pecaId) : undefined;
  const quantidade = Math.max(1, Number(formData.get("quantidade")) || 1);
  const horas = Number(formData.get("horas")) || 0;
  const descricao = String(formData.get("descricao") ?? "").trim();
  let adicionou = false;
  if (peca) {
    adicionarItemDePeca(osId, peca, quantidade, "defeito", "", String(formData.get("explicacao_mecanico") ?? "").trim(), { tipo, justificativa, prova });
    adicionou = true;
  }
  if (horas > 0 && descricao) {
    adicionarItemMaoDeObra(osId, descricao, "defeito", horas, "", { justificativa, prova });
    adicionou = true;
  }
  if (tipo === "diagnostico") {
    adicionarItem(itemDiagnostico(osId, justificativa, prova));
    adicionou = true;
  }
  if (!adicionou) redirect(`/prestador/os/${osId}?erro=Informe+uma+peca+ou+mao+de+obra+na+retificacao`);
  atualizarStatusOS(osId, "retificacao_pendente");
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
    autor: "prestador",
    checklist: { servico_concluido: true, foto_depois: formData.get("foto_depois") === "on", nota_fiscal_pecas: formData.get("nota_fiscal") === "on" },
    observacoes: observacao,
  });
  // Pagamento é liberado só no final (seção 26). O estorno da mão de obra por prazo estourado depende de validação jurídica.
  atualizarStatusOS(osId, "concluida", { observacao_prestador: observacao, pagamento: os.pagamento === "retido" ? "liberado" : os.pagamento });
  voltar(osId);
}

// ---------- Leilão reverso (seção 26) ----------
export async function enviarProposta(formData: FormData) {
  const s = await exigirSessao("prestador");
  const chamadaId = Number(formData.get("chamada_id"));
  const chamada = obterChamada(chamadaId);
  if (!chamada || chamada.status !== "aberta") redirect("/prestador/chamadas");
  const valorMin = Number(formData.get("valor_min"));
  const valorMax = Number(formData.get("valor_max"));
  const prazoDias = Number(formData.get("prazo_dias")) || 1;
  if (!(valorMin > 0) || !(valorMax >= valorMin)) redirect(`/prestador/chamadas/${chamadaId}?erro=Informe+faixa+e+teto+validos`);
  criarProposta({
    chamada_id: chamadaId,
    prestador_id: s.id,
    valor_min: valorMin,
    valor_max: valorMax,
    prazo_dias: prazoDias,
    observacao: String(formData.get("observacao") ?? "").trim(),
  });
  revalidatePath(`/prestador/chamadas/${chamadaId}`);
  redirect(`/prestador/chamadas/${chamadaId}?enviada=1`);
}

// ---------- Aba Outros (seção 31) ----------
export async function proporCategoria(formData: FormData) {
  const s = await exigirSessao("prestador");
  const nome = String(formData.get("nome") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!nome) redirect("/prestador/outros?erro=Informe+o+nome+da+categoria");
  const id = criarCategoriaPersonalizada({
    prestador_id: s.id,
    nome,
    descricao,
    regulada: formData.get("regulada") === "on",
    licenca_informada: formData.get("licenca") === "on",
    atende_domicilio: formData.get("domicilio") === "on",
  });
  revalidatePath("/prestador/outros");
  redirect(`/prestador/outros?criada=${id}`);
}

export async function complementarCategoria(formData: FormData) {
  const s = await exigirSessao("prestador");
  const id = Number(formData.get("categoria_id"));
  const cat = obterCategoriaPersonalizada(id);
  if (!cat || cat.prestador_id !== s.id) redirect("/prestador/outros");
  atualizarCategoriaPersonalizada(id, {
    descricao: String(formData.get("descricao") ?? "").trim(),
    licenca_informada: formData.get("licenca") === "on",
  });
  revalidatePath("/prestador/outros");
  redirect("/prestador/outros");
}

export async function adicionarServicoOutros(formData: FormData) {
  const s = await exigirSessao("prestador");
  const categoriaId = Number(formData.get("categoria_id"));
  const cat = obterCategoriaPersonalizada(categoriaId);
  if (!cat || cat.prestador_id !== s.id) redirect("/prestador/outros");
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) redirect("/prestador/outros?erro=Informe+o+nome+do+servico");
  const tipoBruto = String(formData.get("tipo_preco") ?? "fixo");
  adicionarServicoPersonalizado({
    categoria_id: categoriaId,
    nome,
    tipo_preco: (["fixo", "hora", "orcamento"].includes(tipoBruto) ? tipoBruto : "fixo") as TipoPreco,
    preco: Number(formData.get("preco")) || 0,
    incluido: String(formData.get("incluido") ?? "").trim(),
    tempo_medio_h: Number(formData.get("tempo_medio_h")) || 1,
    area_atendimento: String(formData.get("area_atendimento") ?? "").trim(),
    garantia: String(formData.get("garantia") ?? "").trim(),
  });
  revalidatePath("/prestador/outros");
  redirect("/prestador/outros");
}
