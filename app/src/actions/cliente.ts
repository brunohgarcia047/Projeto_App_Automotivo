"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import {
  aceitarProposta,
  aprovarRetificacao,
  atualizarStatusOS,
  conferirDocumento,
  criarAvaliacao,
  criarChamada,
  criarOS,
  criarVeiculo,
  criarVistoria,
  itemValorFechado,
  obterCategoriaPersonalizada,
  obterOS,
  obterPrestador,
  obterServicoPersonalizado,
  obterVeiculo,
  recusarRetificacao,
  registrarKm,
  trocarLinhaItem,
  trocarLinhaOS,
} from "@/lib/repo";
import { calcularInsulfilm, type AreaInsulfilm, AREAS_INSULFILM } from "@/lib/insulfilm";
import { LINHAS_PECA, PORTES, type ItemOrcamento, type LinhaPeca, type Porte } from "@/lib/tipos";

function linhaValida(v: unknown): LinhaPeca {
  const s = String(v ?? "");
  return (s in LINHAS_PECA ? s : "primeira") as LinhaPeca;
}

export async function cadastrarVeiculo(formData: FormData) {
  const s = await exigirSessao("cliente");
  const placa = String(formData.get("placa") ?? "").trim();
  const marca = String(formData.get("marca") ?? "").trim();
  const modelo = String(formData.get("modelo") ?? "").trim();
  const ano = Number(formData.get("ano"));
  const km = Number(formData.get("km"));
  const porteBruto = String(formData.get("porte") ?? "hatch");
  const porte = (porteBruto in PORTES ? porteBruto : "hatch") as Porte;
  if (!placa || !marca || !modelo || !ano) redirect("/cliente/veiculos/novo?erro=Preencha+todos+os+campos");
  const id = criarVeiculo({
    cliente_id: s.id,
    placa,
    marca,
    modelo,
    ano,
    porte,
    km_atual: km || 0,
    documento_conferido: formData.get("documento") === "on",
  });
  redirect(`/cliente/veiculos/${id}?novo=1`);
}

export async function conferirDocumentoVeiculo(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  conferirDocumento(veiculoId);
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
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

const ITENS_VISTORIA = ["frente_ok", "tras_ok", "lado_esq_ok", "lado_dir_ok", "interior_ok", "painel_ok"] as const;

function lerChecklist(formData: FormData): Record<string, boolean> {
  const checklist: Record<string, boolean> = {};
  for (const item of ITENS_VISTORIA) checklist[item] = formData.get(item) === "on";
  return checklist;
}

export async function registrarVistoriaInicial(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  criarVistoria({
    veiculo_id: veiculoId,
    tipo: "inicial",
    os_id: null,
    autor: "cliente",
    checklist: lerChecklist(formData),
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(veiculoId, km, "vistoria");
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
}

// Seção 30, passo 2: na chegada o cliente faz a própria vistoria (quatro lados, interna e painel).
export async function registrarVistoriaChegada(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  criarVistoria({
    veiculo_id: os.veiculo_id,
    tipo: "chegada_cliente",
    os_id: osId,
    autor: "cliente",
    checklist: lerChecklist(formData),
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(os.veiculo_id, km, "vistoria");
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

export async function solicitarServico(formData: FormData) {
  const s = await exigirSessao("cliente");
  const prestadorId = Number(formData.get("prestador_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const servicoBruto = String(formData.get("servico_id") ?? "");
  const servicoId = servicoBruto ? Number(servicoBruto) : null;
  const tipoBruto = String(formData.get("tipo") ?? "preventiva");
  const tipo = (["preventiva", "corretiva", "avaliacao_presencial"].includes(tipoBruto) ? tipoBruto : "preventiva") as
    | "preventiva"
    | "corretiva"
    | "avaliacao_presencial";
  const descricao = String(formData.get("descricao") ?? "").trim();
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const origem = formData.get("origem") === "qr" ? "qr" : "app";
  const linha = linhaValida(formData.get("linha"));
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
    linha_peca: linha,
  });
  redirect(`/cliente/os/${id}?criada=1`);
}

// Seção 25: pedido de insulfilm calculado por porte, áreas e película.
export async function solicitarInsulfilm(formData: FormData) {
  const s = await exigirSessao("cliente");
  const prestadorId = Number(formData.get("prestador_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const peliculaId = String(formData.get("pelicula") ?? "g70");
  const areas = Object.keys(AREAS_INSULFILM).filter((a) => formData.get(`area_${a}`) === "on") as AreaInsulfilm[];
  const v = obterVeiculo(veiculoId);
  const prestador = obterPrestador(prestadorId);
  if (!v || v.cliente_id !== s.id || !prestador) redirect("/cliente");
  if (!dataAgendada) redirect(`/cliente/prestadores/${prestadorId}?erro=Escolha+uma+data`);
  if (areas.length === 0) redirect(`/cliente/prestadores/${prestadorId}?erro=Escolha+pelo+menos+uma+area`);
  const calc = calcularInsulfilm(v.porte, areas, peliculaId);
  const itens: ItemOrcamento[] = calc.itens.map((i) => ({
    ...itemValorFechado(0, `Película ${calc.pelicula.nome} · ${i.nomeArea} (${i.m2} m²)`, i.material, i.legal ? i.aviso : `ATENÇÃO: ${i.aviso} A película escolhida (${calc.pelicula.transparencia}%) fica abaixo do permitido.`),
    tipo: "peca",
    familia: "",
    garantia_meses: calc.pelicula.garantiaMeses,
  }));
  itens.push({
    ...itemValorFechado(0, `Aplicação de insulfilm (${PORTES[v.porte]})`, 0, ""),
    tipo: "mao_de_obra",
    horas: calc.horas,
    valor_unit: 0,
  });
  const id = criarOS({
    cliente_id: s.id,
    veiculo_id: veiculoId,
    prestador_id: prestadorId,
    servico_id: null,
    tipo: "preventiva",
    descricao: `Insulfilm: ${calc.itens.map((i) => i.nomeArea).join(", ")} com ${calc.pelicula.nome}.`,
    data_agendada: dataAgendada,
    origem: "app",
    linha_peca: "primeira",
    itens,
  });
  redirect(`/cliente/os/${id}?criada=1`);
}

// Seção 31: pedido de serviço de categoria personalizada (aba Outros).
export async function solicitarServicoPersonalizado(formData: FormData) {
  const s = await exigirSessao("cliente");
  const servicoId = Number(formData.get("servico_personalizado_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const descricao = String(formData.get("descricao") ?? "").trim();
  const sv = obterServicoPersonalizado(servicoId);
  const cat = sv ? obterCategoriaPersonalizada(sv.categoria_id) : undefined;
  const v = obterVeiculo(veiculoId);
  if (!sv || !cat || cat.status !== "aprovado" || !v || v.cliente_id !== s.id) redirect("/cliente");
  if (!dataAgendada) redirect(`/cliente/outros/${cat.id}?erro=Escolha+uma+data`);
  const itens =
    sv.tipo_preco === "fixo"
      ? [itemValorFechado(0, `${sv.nome} (preço fixo)`, sv.preco, sv.incluido)]
      : sv.tipo_preco === "hora"
        ? [{ ...itemValorFechado(0, `${sv.nome} (por hora)`, 0, sv.incluido), tipo: "mao_de_obra" as const, horas: sv.tempo_medio_h }]
        : [];
  const id = criarOS({
    cliente_id: s.id,
    veiculo_id: veiculoId,
    prestador_id: cat.prestador_id,
    servico_id: null,
    tipo: sv.tipo_preco === "orcamento" ? "corretiva" : "preventiva",
    descricao: `${cat.nome} · ${sv.nome}. ${descricao}`,
    data_agendada: dataAgendada,
    origem: "app",
    linha_peca: "primeira",
    itens,
  });
  redirect(`/cliente/os/${id}?criada=1`);
}

// Seção 29: trocar a linha de uma peça (ou de todas) antes da aprovação.
export async function trocarLinhaPeca(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const itemBruto = String(formData.get("item_id") ?? "");
  const linha = linhaValida(formData.get("linha"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (!["solicitada", "orcamento_enviado"].includes(os.status)) redirect(`/cliente/os/${osId}?erro=Depois+de+aprovada+a+troca+exige+nova+aprovacao`);
  if (itemBruto) {
    const ok = trocarLinhaItem(Number(itemBruto), osId, linha);
    if (!ok) redirect(`/cliente/os/${osId}?erro=Essa+linha+nao+esta+em+estoque+na+autopeca+parceira`);
  } else {
    trocarLinhaOS(osId, linha);
  }
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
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

// Seção 30: retificação. Aprova a diferença ou recusa (leva o carro sem pagar).
export async function responderRetificacao(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const decisao = String(formData.get("decisao"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (os.status !== "retificacao_pendente") redirect(`/cliente/os/${osId}`);
  if (decisao === "aprovar") aprovarRetificacao(osId);
  else recusarRetificacao(osId);
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

// Seção 30, passo 5: até a entrada do veículo nenhum pagamento foi feito; cancelar é sem custo.
export async function cancelarOS(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (["solicitada", "confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado"].includes(os.status) && os.pagamento === "nenhum") {
    atualizarStatusOS(osId, "cancelada");
  }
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

// ---------- Leilão reverso (seção 26, médio reparo) ----------
export async function abrirChamada(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const descricao = String(formData.get("descricao") ?? "").trim();
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (!descricao) redirect("/cliente/chamadas/nova?erro=Descreva+o+dano");
  if (formData.get("fotos_externas") !== "on") redirect("/cliente/chamadas/nova?erro=Fotos+externas+sao+obrigatorias");
  const id = criarChamada({
    cliente_id: s.id,
    veiculo_id: veiculoId,
    descricao,
    fotos_externas: true,
    fotos_internas: formData.get("fotos_internas") === "on",
    video: formData.get("video") === "on",
  });
  redirect(`/cliente/chamadas/${id}?criada=1`);
}

export async function escolherProposta(formData: FormData) {
  const s = await exigirSessao("cliente");
  const chamadaId = Number(formData.get("chamada_id"));
  const propostaId = Number(formData.get("proposta_id"));
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  if (!dataAgendada) redirect(`/cliente/chamadas/${chamadaId}?erro=Escolha+uma+data`);
  const osId = aceitarProposta(chamadaId, propostaId, dataAgendada);
  if (!osId) redirect(`/cliente/chamadas/${chamadaId}?erro=Proposta+invalida`);
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  redirect(`/cliente/os/${osId}?criada=1`);
}
