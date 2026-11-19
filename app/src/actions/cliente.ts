"use server";

import { redirect } from "next/navigation";
import { lerChecklist } from "@/lib/checklist";
import { ITENS_VISTORIA } from "@/lib/vistoria-itens";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import {
  aceitarProposta,
  aceitarSaida,
  alterarStatusAnuncio,
  alternarFavorito,
  alternarPremium,
  aprovarRetificacao,
  atualizarStatusOS,
  comprarPromocao,
  conferirDocumento,
  criarAnuncio,
  criarAvaliacao,
  criarChamada,
  criarOS,
  criarOSEmergencia,
  criarOSGarantia,
  criarVeiculo,
  placaEmUso,
  anuncioAtivoDoVeiculo,
  criarVistoria,
  ehFavorito,
  enviarMensagem,
  itemValorFechado,
  obterAnuncio,
  obterCategoriaPersonalizada,
  obterCliente,
  obterOS,
  obterPrestador,
  obterServico,
  obterServicoPersonalizado,
  obterVeiculo,
  prestadoresEmergencia,
  recusarRetificacao,
  registrarAvariaSaida,
  registrarKm,
  solicitarLaudo,
  trocarLinhaItem,
  trocarLinhaOS,
} from "@/lib/repo";
import { criarTarefa } from "@/lib/frota";
import { encontrarModelos, vincularVeiculo } from "@/lib/referencia";
import { calcularInsulfilm, type AreaInsulfilm, AREAS_INSULFILM } from "@/lib/insulfilm";
import { EMERGENCIAS, LINHAS_PECA, PORTES, type ItemOrcamento, type LinhaPeca, type Porte, type TipoEmergencia, type TipoLaudo } from "@/lib/tipos";

function linhaValida(v: unknown): LinhaPeca {
  const s = String(v ?? "");
  return (s in LINHAS_PECA ? s : "primeira") as LinhaPeca;
}

// Agendar no passado não faz sentido: a data precisa ser hoje ou depois.
function dataPassada(d: string): boolean {
  return d < new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10); // horário de Brasília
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
  if (placaEmUso(placa)) redirect("/cliente/veiculos/novo?erro=Esta+placa+ja+esta+cadastrada+no+app");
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
  // Liga o carro à base de referência (sozinho se houver um só motor; senão a tela do veículo pede para escolher).
  const criado = obterVeiculo(id);
  if (criado) vincularVeiculo(criado);
  redirect(`/cliente/veiculos/${id}?novo=1`);
}

export async function escolherMotorAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const v = obterVeiculo(Number(formData.get("veiculo_id")));
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  const refId = String(formData.get("ref_modelo_id") ?? "");
  if (!encontrarModelos(v.marca, v.modelo, v.ano).some((m) => m.id === refId)) redirect(`/cliente/veiculos/${v.id}?erro=Escolha+uma+das+opcoes`);
  vincularVeiculo(v, refId);
  revalidatePath(`/cliente/veiculos/${v.id}`);
  redirect(`/cliente/veiculos/${v.id}`);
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
  const porFoto = formData.get("foto") === "on";
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (km > 0) registrarKm(veiculoId, km, porFoto ? "cliente_foto" : "cliente_digitado");
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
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
    checklist: lerChecklist(formData, ITENS_VISTORIA),
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(veiculoId, km, "vistoria");
  revalidatePath(`/cliente/veiculos/${veiculoId}`);
  redirect(`/cliente/veiculos/${veiculoId}`);
}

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
    checklist: lerChecklist(formData, ITENS_VISTORIA),
    observacoes: String(formData.get("observacoes") ?? "").trim(),
  });
  const km = Number(formData.get("km"));
  if (km > 0) registrarKm(os.veiculo_id, km, "vistoria");
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

// Favoritos (seção 2). Favorito vindo pelo QR da oficina paga a taxa menor.
export async function alternarFavoritoAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const prestadorId = Number(formData.get("prestador_id"));
  const voltar = String(formData.get("voltar") ?? `/cliente/prestadores/${prestadorId}`);
  if (obterPrestador(prestadorId)) alternarFavorito(s.id, prestadorId);
  revalidatePath(voltar);
  redirect(voltar);
}

export async function alternarPremiumAction() {
  const s = await exigirSessao("cliente");
  alternarPremium(s.id);
  revalidatePath("/cliente");
  redirect("/cliente/conta");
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
  const linha = linhaValida(formData.get("linha"));
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/prestadores/${prestadorId}?erro=Escolha+uma+data+a+partir+de+hoje`);
  // Oficina própria de frotista: o pedido entra na fila do mecânico (só veículos da frota).
  const alvo = obterPrestador(prestadorId);
  if (alvo?.frotista_id) {
    if (!v.veiculo_frota_id) redirect(`/cliente/prestadores/${prestadorId}?erro=A+oficina+propria+atende+so+os+veiculos+da+frota`);
    const sv = servicoId ? obterServico(servicoId) : undefined;
    criarTarefa({ frotista_id: alvo.frotista_id, veiculo_id: v.veiculo_frota_id, tipo: "agendamento", titulo: sv?.nome ?? "Agendamento", descricao, prazo: dataAgendada, espera: true, origem: "agendamento", solicitante: obterCliente(s.id)?.nome ?? "Cliente" });
    redirect("/cliente/locacao?relato=1");
  }
  // Origem: cliente que tem a oficina como favorita (veio pelo QR/link) paga a taxa menor (seção 6.4).
  const origem = formData.get("origem") === "qr" || ehFavorito(s.id, prestadorId) ? "qr" : "app";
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
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/prestadores/${prestadorId}?erro=Escolha+uma+data+a+partir+de+hoje`);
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
    origem: ehFavorito(s.id, prestadorId) ? "qr" : "app",
    linha_peca: "primeira",
    itens,
  });
  redirect(`/cliente/os/${id}?criada=1`);
}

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
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/outros/${cat.id}?erro=Escolha+uma+data+a+partir+de+hoje`);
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

// Emergência (seção 4): botão vermelho, GPS, tipo do problema, escolha do prestador e destino.
export async function pedirEmergencia(formData: FormData) {
  const s = await exigirSessao("cliente");
  const tipo = String(formData.get("tipo") ?? "") as TipoEmergencia;
  const prestadorId = Number(formData.get("prestador_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const destino = String(formData.get("destino") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!(tipo in EMERGENCIAS)) redirect("/cliente/emergencia");
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  const cliente = (await import("@/lib/repo")).obterCliente(s.id)!;
  const opcao = prestadoresEmergencia(tipo, cliente).find((p) => p.id === prestadorId);
  if (!opcao) redirect(`/cliente/emergencia?tipo=${tipo}&erro=Prestador+indisponivel`);
  const id = criarOSEmergencia({ cliente_id: s.id, veiculo_id: veiculoId, prestador_id: prestadorId, tipo, preco: opcao.preco, destino, descricao });
  redirect(`/cliente/os/${id}?criada=1`);
}

// Promoções (seção 3): compra vira OS já aprovada; desconto conta na economia do cliente.
export async function comprarPromocaoAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const campanhaId = Number(formData.get("campanha_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente");
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/promocoes?erro=Escolha+uma+data+a+partir+de+hoje`);
  const osId = comprarPromocao(campanhaId, s.id, veiculoId, dataAgendada);
  if (!osId) redirect("/cliente/promocoes?erro=Promocao+indisponivel+ou+esgotada");
  redirect(`/cliente/os/${osId}?criada=1`);
}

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

// Seção 6.2 passo 7: cliente aprova a vistoria de saída (libera o pagamento) ou registra avaria (abre disputa).
export async function responderSaida(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const decisao = String(formData.get("decisao"));
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (os.status !== "pronta") redirect(`/cliente/os/${osId}`);
  if (decisao === "aprovar") aceitarSaida(osId);
  else {
    const descricao = String(formData.get("avaria") ?? "").trim();
    if (!descricao) redirect(`/cliente/os/${osId}?erro=Descreva+a+avaria`);
    registrarAvariaSaida(osId, descricao);
  }
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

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

// Avaliação com notas por atendimento, preço, prazo e qualidade (seção 7.8).
export async function avaliarServico(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const nota = (k: string) => Math.min(5, Math.max(1, Number(formData.get(k)) || 5));
  const comentario = String(formData.get("comentario") ?? "").trim();
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  if (os.status !== "concluida" || os.avaliacao) redirect(`/cliente/os/${osId}`);
  criarAvaliacao({
    os_id: osId,
    prestador_id: os.prestador_id,
    cliente_id: s.id,
    notas: { atendimento: nota("nota_atendimento"), preco: nota("nota_preco"), prazo: nota("nota_prazo"), qualidade: nota("nota_qualidade") },
    comentario,
  });
  revalidatePath(`/cliente/os/${osId}`);
  redirect(`/cliente/os/${osId}`);
}

// OS de garantia (seção 7.5): ligada à original, sem cobrança.
export async function acionarGarantia(formData: FormData) {
  const s = await exigirSessao("cliente");
  const osId = Number(formData.get("os_id"));
  const descricao = String(formData.get("descricao") ?? "").trim();
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id || os.status !== "concluida") redirect("/cliente");
  if (!descricao || !dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/os/${osId}?erro=Descreva+o+problema+e+escolha+a+data`);
  const nova = criarOSGarantia(os, descricao, dataAgendada);
  redirect(`/cliente/os/${nova}?criada=1`);
}

// ---------- Leilão reverso ----------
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
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/chamadas/${chamadaId}?erro=Escolha+uma+data+a+partir+de+hoje`);
  const osId = aceitarProposta(chamadaId, propostaId, dataAgendada);
  if (!osId) redirect(`/cliente/chamadas/${chamadaId}?erro=Proposta+invalida`);
  const os = obterOS(osId);
  if (!os || os.cliente_id !== s.id) redirect("/cliente");
  redirect(`/cliente/os/${osId}?criada=1`);
}

// ---------- Vistoria / laudo (seção 8.10) ----------
export async function pedirLaudo(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const prestadorId = Number(formData.get("prestador_id"));
  const tipo = String(formData.get("tipo") ?? "cautelar") as TipoLaudo;
  const dataAgendada = String(formData.get("data_agendada") ?? "");
  const v = obterVeiculo(veiculoId);
  const p = obterPrestador(prestadorId);
  // Vistoria condicionada pode ser pedida pelo comprador para carro de outro.
  if (!v || !p || p.categoria !== "vistoria") redirect("/cliente");
  if (tipo !== "condicionada" && v.cliente_id !== s.id) redirect("/cliente");
  if (!dataAgendada || dataPassada(dataAgendada)) redirect(`/cliente/veiculos/${veiculoId}?erro=Escolha+a+data+a+partir+de+hoje`);
  solicitarLaudo({ veiculo_id: veiculoId, prestador_id: prestadorId, tipo, solicitante_id: s.id, data_agendada: dataAgendada });
  const voltar = String(formData.get("voltar") ?? `/cliente/veiculos/${veiculoId}`);
  revalidatePath(voltar);
  redirect(`${voltar}${voltar.includes("?") ? "&" : "?"}laudo=1`);
}

// ---------- Venda de veículos (seção 9) ----------
export async function publicarAnuncio(formData: FormData) {
  const s = await exigirSessao("cliente");
  const veiculoId = Number(formData.get("veiculo_id"));
  const preco = Number(formData.get("preco"));
  const descricao = String(formData.get("descricao") ?? "").trim();
  const v = obterVeiculo(veiculoId);
  if (!v || v.cliente_id !== s.id) redirect("/cliente/vender");
  if (!(preco > 0)) redirect("/cliente/vender?erro=Informe+o+preco");
  if (anuncioAtivoDoVeiculo(veiculoId)) redirect("/cliente/vender?erro=Este+carro+ja+tem+um+anuncio+ativo");
  const defeitos = formData.getAll("defeito").map(String);
  const id = criarAnuncio({ veiculo_id: veiculoId, vendedor_id: s.id, preco, defeitos, descricao, fotos_padrao: formData.get("fotos_padrao") === "on" });
  redirect(`/cliente/anuncios/${id}?criado=1`);
}

export async function mudarStatusAnuncio(formData: FormData) {
  const s = await exigirSessao("cliente");
  const id = Number(formData.get("anuncio_id"));
  const status = String(formData.get("status")) as "ativo" | "vendido" | "pausado";
  if (["ativo", "vendido", "pausado"].includes(status)) alterarStatusAnuncio(id, s.id, status);
  revalidatePath(`/cliente/anuncios/${id}`);
  redirect(`/cliente/anuncios/${id}`);
}

export async function enviarMensagemAnuncio(formData: FormData) {
  const s = await exigirSessao("cliente");
  const id = Number(formData.get("anuncio_id"));
  const texto = String(formData.get("texto") ?? "").trim();
  const proposta = Number(formData.get("proposta")) || 0;
  const a = obterAnuncio(id);
  if (!a || a.status !== "ativo") redirect("/cliente/anuncios");
  if (!texto && !proposta) redirect(`/cliente/anuncios/${id}?erro=Escreva+uma+mensagem+ou+proposta`);
  // Conversa privada: o comprador fala com o vendedor; o vendedor responde a um interessado que já escreveu.
  let para = a.vendedor_id;
  if (s.id === a.vendedor_id) {
    para = Number(formData.get("para")) || 0;
    if (!a.mensagens.some((m) => m.de_cliente_id === para)) redirect(`/cliente/anuncios/${id}?erro=Escolha+o+interessado+que+vai+receber+a+resposta`);
  }
  enviarMensagem(id, s.id, texto, proposta, para);
  revalidatePath(`/cliente/anuncios/${id}`);
  redirect(`/cliente/anuncios/${id}`);
}
