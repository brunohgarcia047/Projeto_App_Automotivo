"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { exigirFrota } from "@/lib/sessao-frota";
import { atualizarConfigFrotista, criarVistoriaFrota, encomendarPecaFrota, listarVeiculosFrota, obterFrotista, obterTarefa, obterVeiculoFrota, parRetiradaDevolucao, vinculoAtual, criarContestacao, confirmarVistoriaUsuario, confirmarVinculo, obterVistoriaFrota, anexarDocumento } from "@/lib/frota";
import {
  anexarPdfContrato,
  carroLiberadoParaCliente,
  conferirPagamento,
  contratoAtivoDoCliente,
  criarConvite,
  criarContrato,
  criarProprietario,
  criarSolicitacao,
  decidirOrcamento,
  decidirSolicitacao,
  definirOfertas,
  devolverVeiculo,
  encerrarContrato,
  enviarComprovante,
  enviarOrcamentoOficina,
  excluirContaCliente,
  liberarCarroReserva,
  motoristaPagou,
  obterContrato,
  obterSolicitacao,
  puxarCarroParaCliente,
  registrarEntradaProprietario,
  relatarProblema,
  trocarVeiculo,
  concluirNoParceiro,
  type OpcaoLavacao,
} from "@/lib/frota-locacao";
import { limparSessao } from "@/lib/sessao";
import { obterCliente, obterPrestador, registrarKm } from "@/lib/repo";
import { ITENS_VISTORIA_FROTA } from "@/lib/frota-tipos";

function check(f: FormData): Record<string, boolean> {
  const c: Record<string, boolean> = {};
  for (const [k] of ITENS_VISTORIA_FROTA) c[k] = f.get(k) === "on";
  return c;
}
function checkPrefixo(f: FormData, prefixo: string): Record<string, boolean> {
  const c: Record<string, boolean> = {};
  for (const [k] of ITENS_VISTORIA_FROTA) c[k] = f.get(`${prefixo}${k}`) === "on";
  return c;
}

// =====================================================================
// Lado da locadora (administrador)
// =====================================================================
async function locadora() {
  return exigirFrota({ modulo: "locacao", permissao: "gestao" });
}

export async function decidirSolicitacaoAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("solicitacao_id"));
  const s = obterSolicitacao(id);
  if (!s || s.frotista_id !== ctx.frota.id) redirect("/frota/locacao/solicitacoes");
  const aprovar = String(formData.get("decisao")) === "aprovar";
  const motivo = String(formData.get("motivo") ?? "").trim();
  if (!aprovar && !motivo) redirect("/frota/locacao/solicitacoes?erro=Informe+o+motivo+da+recusa");
  const veic = Number(formData.get("veiculo_id")) || null;
  decidirSolicitacao(id, aprovar, motivo, veic);
  revalidatePath("/frota/locacao/solicitacoes");
  redirect("/frota/locacao/solicitacoes");
}

export async function criarConviteAction(formData: FormData) {
  const ctx = await locadora();
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) redirect("/frota/locacao/solicitacoes?erro=Informe+o+nome");
  const codigo = criarConvite({ frotista_id: ctx.frota.id, nome, cpf: String(formData.get("cpf") ?? "").trim(), veiculo_id: Number(formData.get("veiculo_id")) || null });
  revalidatePath("/frota/locacao/solicitacoes");
  redirect(`/frota/locacao/solicitacoes?convite=${codigo}`);
}

export async function criarContratoAction(formData: FormData) {
  const ctx = await locadora();
  const clienteId = Number(formData.get("cliente_id"));
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculoFrota(veiculoId);
  if (!obterCliente(clienteId) || !v || v.frotista_id !== ctx.frota.id) redirect("/frota/locacao/contratos?erro=Dados+invalidos");
  if (v.status !== "disponivel") redirect("/frota/locacao/contratos?erro=Veiculo+nao+esta+disponivel");
  const valor = Number(formData.get("valor_semanal")) || v.valor_semanal;
  const id = criarContrato({ frotista_id: ctx.frota.id, cliente_id: clienteId, veiculo_id: veiculoId, valor_semanal: valor });
  // libera o carro para o CPF (o cliente digita a placa depois)
  criarSolicitacao({ frotista_id: ctx.frota.id, cliente_id: clienteId, veiculo_id: veiculoId, tipo: "balcao", documentos: "contrato em papel", aprovada: true });
  revalidatePath("/frota/locacao/contratos");
  redirect(`/frota/locacao/contratos?novo=${id}`);
}

// O contrato continua em papel: o funcionário escaneia e sobe em PDF. Só então o vínculo é liberado.
export async function anexarPdfAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("contrato_id"));
  const c = obterContrato(id);
  if (!c || c.frotista_id !== ctx.frota.id) redirect("/frota/locacao/contratos");
  const nome = String(formData.get("pdf") ?? "").trim();
  if (!anexarPdfContrato(id, nome, ctx.usuario.nome)) redirect("/frota/locacao/contratos?erro=Anexe+o+PDF+do+contrato+(nome+terminando+em+.pdf)");
  revalidatePath("/frota/locacao/contratos");
  redirect("/frota/locacao/contratos?ok=1");
}

export async function conferirPagamentoAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("pagamento_id"));
  const aprovar = String(formData.get("decisao")) === "aprovar";
  const motivo = String(formData.get("motivo") ?? "").trim();
  if (!aprovar && !motivo) redirect("/frota/locacao/pagamentos?erro=Informe+o+motivo+da+recusa");
  conferirPagamento(id, aprovar, motivo, ctx.usuario.nome);
  revalidatePath("/frota/locacao/pagamentos");
  redirect("/frota/locacao/pagamentos");
}

export async function salvarConfigLocadora(formData: FormData) {
  const ctx = await locadora();
  const n = (k: string, padrao: number) => {
    const v = Number(formData.get(k));
    return Number.isFinite(v) && formData.get(k) !== "" ? v : padrao;
  };
  atualizarConfigFrotista(ctx.frota.id, {
    limite_km_mensal: n("limite_km_mensal", ctx.frota.limite_km_mensal),
    custo_km_excedente: n("custo_km_excedente", ctx.frota.custo_km_excedente),
    comissao_pct: n("comissao_pct", ctx.frota.comissao_pct),
    taxa_fixa: n("taxa_fixa", ctx.frota.taxa_fixa),
    taxa_fixa_periodo: (["semanal", "mensal", "trimestral"].includes(String(formData.get("taxa_fixa_periodo"))) ? String(formData.get("taxa_fixa_periodo")) : "mensal") as "semanal" | "mensal" | "trimestral",
    alerta_km_1: n("alerta_km_1", ctx.frota.alerta_km_1),
    alerta_km_2: n("alerta_km_2", ctx.frota.alerta_km_2),
    intervalo_oleo_km: n("intervalo_oleo_km", ctx.frota.intervalo_oleo_km),
  });
  // valor semanal de cada carro
  for (const v of listarVeiculosFrota(ctx.frota.id)) {
    const val = formData.get(`valor_${v.id}`);
    if (val !== null && val !== "" && Number.isFinite(Number(val))) {
      const { db } = await import("@/lib/db");
      db().prepare("UPDATE veiculos_frota SET valor_semanal = ? WHERE id = ? AND frotista_id = ?").run(Number(val), v.id, ctx.frota.id);
    }
  }
  revalidatePath("/frota/locacao/config");
  redirect("/frota/locacao/config?salvo=1");
}

export async function devolverAction(formData: FormData) {
  const ctx = await locadora();
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculoFrota(veiculoId);
  if (!v || v.frotista_id !== ctx.frota.id || !vinculoAtual(veiculoId)) redirect("/frota/locacao/devolucao?erro=Veiculo+sem+vinculo");
  const lavacao = (["nenhuma", "aqui", "parceiro"].includes(String(formData.get("lavacao"))) ? String(formData.get("lavacao")) : "nenhuma") as OpcaoLavacao;
  const servicos = ["lavagem", "higienizacao", "polimento"].filter((s) => formData.get(`lav_${s}`) === "on").map((s) => ({ lavagem: "Lavação", higienizacao: "Higienização", polimento: "Polimento" })[s]!);
  const parceiro = Number(formData.get("parceiro_id")) || null;
  if (lavacao === "parceiro" && !parceiro) redirect("/frota/locacao/devolucao?erro=Escolha+o+parceiro+de+lavacao");
  const r = devolverVeiculo({ veiculo_id: veiculoId, responsavel: ctx.usuario.nome, checklist: check(formData), km: Number(formData.get("km")) || v.km_atual, observacoes: String(formData.get("observacoes") ?? "").trim(), lavacao: lavacao === "nenhuma" && servicos.length ? "aqui" : lavacao, servicosLavacao: servicos, parceiro_id: parceiro });
  revalidatePath("/frota/locacao/devolucao");
  redirect(`/frota/locacao/devolucao?devolvido=${r.vistoriaId ?? ""}&veiculo=${veiculoId}`);
}

export async function trocarVeiculoAction(formData: FormData) {
  const ctx = await locadora();
  const contratoId = Number(formData.get("contrato_id"));
  const c = obterContrato(contratoId);
  if (!c || c.frotista_id !== ctx.frota.id) redirect("/frota/locacao/devolucao");
  const parceiro = Number(formData.get("parceiro_id")) || null;
  const lav = (["nenhuma", "aqui", "parceiro"].includes(String(formData.get("lavacao"))) ? String(formData.get("lavacao")) : "aqui") as OpcaoLavacao;
  const ok = trocarVeiculo({
    contrato_id: contratoId,
    novo_veiculo_id: Number(formData.get("novo_veiculo_id")),
    responsavel: ctx.usuario.nome,
    checklistDevolucao: checkPrefixo(formData, "dev_"),
    checklistRetirada: checkPrefixo(formData, "ret_"),
    kmDevolucao: Number(formData.get("km_devolucao")) || c.veiculo.km_atual,
    kmRetirada: Number(formData.get("km_retirada")) || 0,
    observacoes: String(formData.get("observacoes") ?? "").trim(),
    lavacao: lav,
    parceiro_id: parceiro,
  });
  if (!ok) redirect("/frota/locacao/devolucao?erro=Troca+nao+realizada+(o+novo+carro+precisa+estar+disponivel)");
  revalidatePath("/frota/locacao/devolucao");
  redirect("/frota/locacao/devolucao?trocado=1");
}

export async function encerrarContratoAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("contrato_id"));
  const c = obterContrato(id);
  if (!c || c.frotista_id !== ctx.frota.id) redirect("/frota/locacao/contratos");
  encerrarContrato(id, ctx.usuario.nome);
  revalidatePath("/frota/locacao/contratos");
  redirect("/frota/locacao/contratos?encerrado=1");
}

// Manutenção: aprovar o orçamento da oficina e definir quem paga.
export async function decidirOrcamentoAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("tarefa_id"));
  const t = obterTarefa(id);
  if (!t || t.frotista_id !== ctx.frota.id) redirect("/frota/locacao/manutencao");
  const aprovar = String(formData.get("decisao")) === "aprovar";
  const quem = String(formData.get("quem_paga")) === "motorista" ? "motorista" : "locadora";
  const pecas = formData.get("pecas_locadora") === "on";
  decidirOrcamento(id, aprovar, quem, ctx.usuario.nome, pecas);
  const pecaId = Number(formData.get("peca_id"));
  if (aprovar && pecas && pecaId && t.parceiro_id) {
    encomendarPecaFrota({ tarefa_id: id, veiculo_id: t.veiculo_id, frotista_id: ctx.frota.id, peca_id: pecaId, quantidade: Math.max(1, Number(formData.get("quantidade")) || 1), entrega_prestador_id: t.parceiro_id });
  }
  revalidatePath("/frota/locacao/manutencao");
  redirect("/frota/locacao/manutencao");
}

export async function liberarReservaAction(formData: FormData) {
  const ctx = await locadora();
  const id = Number(formData.get("tarefa_id"));
  const t = obterTarefa(id);
  if (!t || t.frotista_id !== ctx.frota.id) redirect("/frota/locacao/manutencao");
  const ok = liberarCarroReserva(id, Number(formData.get("reserva_id")), ctx.usuario.nome);
  revalidatePath("/frota/locacao/manutencao");
  redirect(`/frota/locacao/manutencao${ok ? "?reserva=1" : "?erro=Nao+foi+possivel+liberar+o+carro+reserva"}`);
}

export async function criarProprietarioAction(formData: FormData) {
  const ctx = await locadora();
  const nome = String(formData.get("nome") ?? "").trim();
  const cpf = String(formData.get("cpf") ?? "").trim();
  if (!nome || !cpf) redirect("/frota/locacao/proprietarios?erro=Informe+nome+e+CPF");
  criarProprietario(ctx.frota.id, nome, cpf, String(formData.get("telefone") ?? "").trim());
  revalidatePath("/frota/locacao/proprietarios");
  redirect("/frota/locacao/proprietarios");
}

// Entrada de veículo de proprietário: vistoria inicial + 3 documentos. A IA compara nome, CPF, placa e RENAVAM.
export async function entradaProprietarioAction(formData: FormData) {
  const ctx = await locadora();
  const g = (k: string) => String(formData.get(k) ?? "").trim();
  const propId = Number(formData.get("proprietario_id"));
  const placa = g("placa");
  if (!propId || !placa || !g("modelo")) redirect("/frota/locacao/entrada?erro=Informe+proprietario,+placa+e+modelo");
  const r = registrarEntradaProprietario({
    frotista_id: ctx.frota.id,
    proprietario_id: propId,
    veiculo: { placa, marca: g("marca"), modelo: g("modelo"), ano: Number(g("ano")) || 0, renavam: g("renavam"), km: Number(g("km")) || 0, valor_semanal: Number(g("valor_semanal")) || 650 },
    docs: {
      veiculo: { nome: g("v_nome"), cpf: g("v_cpf"), placa: g("v_placa"), renavam: g("v_renavam") },
      proprietario: { nome: g("p_nome"), cpf: g("p_cpf") },
      procuracao: { nome: g("pr_nome"), cpf: g("pr_cpf"), placa: g("pr_placa"), renavam: g("pr_renavam") },
    },
    checklist: check(formData),
    observacoes: g("observacoes"),
    responsavel: ctx.usuario.nome,
  });
  revalidatePath("/frota/locacao/entrada");
  redirect(`/frota/locacao/entrada?veiculo=${r.veiculoId}&incons=${r.inconsistencias.length}`);
}

// =====================================================================
// Lado do cliente (motorista)
// =====================================================================
export async function solicitarLocacaoAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const frota = obterFrotista(Number(formData.get("frotista_id")));
  if (!frota || frota.tipo !== "locadora") redirect("/cliente/locacao");
  const tipo = String(formData.get("tipo")) === "ja_cliente" ? "ja_cliente" : "novo";
  let veiculoId = Number(formData.get("veiculo_id")) || null;
  if (tipo === "ja_cliente") {
    const cod = String(formData.get("placa_codigo") ?? "").trim();
    if (!cod) redirect("/cliente/locacao?erro=Informe+a+placa+ou+o+codigo");
    const v = listarVeiculosFrota(frota.id).find((x) => x.placa.replace(/[^A-Z0-9]/g, "") === cod.toUpperCase().replace(/[^A-Z0-9]/g, "") || x.qr_codigo === cod.toUpperCase());
    veiculoId = v?.id ?? null;
    criarSolicitacao({ frotista_id: frota.id, cliente_id: s.id, veiculo_id: veiculoId, tipo, documentos: "informou placa ou código", codigo: cod });
  } else {
    if (formData.get("cnh") !== "on" || formData.get("residencia") !== "on") redirect("/cliente/locacao?erro=Envie+a+CNH+e+o+comprovante+de+residencia");
    if (!veiculoId) redirect("/cliente/locacao?erro=Escolha+um+carro");
    criarSolicitacao({ frotista_id: frota.id, cliente_id: s.id, veiculo_id: veiculoId, tipo, documentos: "CNH; comprovante de residência" });
  }
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?enviada=1");
}

// Depois de liberado, o cliente digita a placa. Só vale se bater com o carro liberado para o CPF.
export async function confirmarPlacaAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const r = carroLiberadoParaCliente(s.id, String(formData.get("placa") ?? ""));
  if (!r.ok) redirect(`/cliente/locacao?erro=${encodeURIComponent(r.motivo)}`);
  if (!r.contrato || r.contrato.status !== "ativo") redirect("/cliente/locacao?erro=Carro+liberado,+mas+o+contrato+em+papel+ainda+nao+foi+anexado+pela+locadora");
  puxarCarroParaCliente(s.id, r.veiculo.id);
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?carro=1");
}

export async function enviarComprovanteAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const arquivo = String(formData.get("comprovante") ?? "").trim();
  if (!enviarComprovante(Number(formData.get("pagamento_id")), s.id, arquivo)) redirect("/cliente/locacao?erro=Anexe+o+comprovante+do+Pix");
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?comprovante=1");
}

export async function kmSemanalAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const c = contratoAtivoDoCliente(s.id);
  const km = Number(formData.get("km"));
  if (!c || !(km >= c.veiculo.km_atual)) redirect("/cliente/locacao?erro=Km+invalido");
  const v = puxarCarroParaCliente(s.id, c.veiculo_id);
  registrarKm(v, km, formData.get("foto") === "on" ? "cliente_foto" : "cliente_digitado");
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?km=1");
}

// Vistoria digital mensal feita pelo cliente: 4 lados, pneus e painel, mais um vídeo curto.
export async function vistoriaMensalAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const c = contratoAtivoDoCliente(s.id);
  if (!c) redirect("/cliente/locacao");
  const vin = vinculoAtual(c.veiculo_id);
  if (formData.get("video") !== "on") redirect("/cliente/locacao?erro=A+vistoria+mensal+exige+um+video+curto");
  criarVistoriaFrota({ veiculo_id: c.veiculo_id, vinculo_id: vin?.id ?? null, tipo: "mensal", autor: c.cliente.nome, checklist: check(formData), km: Number(formData.get("km")) || c.veiculo.km_atual, observacoes: String(formData.get("observacoes") ?? "").trim(), confirmado_usuario: true, video: true });
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?vistoria=1");
}

// O usuário confirma a retirada e, na devolução, concorda ou contesta marcando o ponto.
export async function posicaoVistoriaCliente(formData: FormData) {
  const s = await exigirSessao("cliente");
  const c = contratoAtivoDoCliente(s.id);
  const vist = obterVistoriaFrota(Number(formData.get("vistoria_id")));
  const vinId = vist?.vinculo_id;
  if (!vist || !vinId) redirect("/cliente/locacao");
  const { db } = await import("@/lib/db");
  const dono = db().prepare("SELECT pessoa_id, pessoa_tipo FROM vinculos WHERE id = ?").get(vinId) as { pessoa_id: number; pessoa_tipo: string } | undefined;
  if (!dono || dono.pessoa_tipo !== "cliente" || dono.pessoa_id !== s.id) redirect("/cliente/locacao");
  void c;
  if (String(formData.get("posicao")) === "contestar") {
    const ponto = String(formData.get("ponto") ?? "").trim();
    const justificativa = String(formData.get("justificativa") ?? "").trim();
    if (!ponto || !justificativa) redirect("/cliente/locacao?erro=Contestacao+exige+o+ponto+e+a+justificativa");
    criarContestacao({ vistoria_id: vist.id, ponto, justificativa, foto: formData.get("foto") === "on" });
  } else {
    confirmarVistoriaUsuario(vist.id);
    confirmarVinculo(vinId);
  }
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?posicao=1");
}

// O motorista relata o problema e agenda numa oficina liberada pela locadora.
export async function relatarProblemaAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const c = contratoAtivoDoCliente(s.id);
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!c || !descricao) redirect("/cliente/locacao?erro=Descreva+o+problema");
  const oficina = String(formData.get("oficina")) === "propria" ? "propria" : Number(formData.get("oficina"));
  if (oficina !== "propria" && !obterPrestador(oficina)) redirect("/cliente/locacao?erro=Escolha+a+oficina");
  relatarProblema({ frotista_id: c.frotista_id, veiculo_id: c.veiculo_id, cliente: c.cliente, descricao, oficina });
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?relato=1");
}

export async function pagarMauUsoAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  motoristaPagou(Number(formData.get("tarefa_id")), s.id);
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?pago=1");
}

// Fim de contrato: a conta NÃO é apagada. O app oferece cadastrar um carro próprio, alugar de novo ou ver carros à venda.
export async function autorizarOfertasAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  definirOfertas(s.id, formData.get("ofertas") === "on");
  revalidatePath("/cliente/locacao");
  redirect("/cliente/locacao?ofertas=1");
}

export async function excluirContaAction() {
  const s = await exigirSessao("cliente");
  excluirContaCliente(s.id);
  await limparSessao();
  redirect("/?conta_excluida=1");
}

// =====================================================================
// Lado da oficina parceira (prestador)
// =====================================================================
export async function orcamentoParceiroAction(formData: FormData) {
  const s = await exigirSessao("prestador");
  const id = Number(formData.get("tarefa_id"));
  const pecas = Number(formData.get("pecas")) || 0;
  const mo = Number(formData.get("mao_de_obra")) || 0;
  const diag = String(formData.get("diagnostico") ?? "").trim();
  if (!diag || formData.get("fotos") !== "on" || !(pecas + mo > 0)) redirect("/prestador/frotas?erro=Diagnostico+com+fotos+e+orcamento+separado+em+pecas+e+mao+de+obra");
  enviarOrcamentoOficina(id, s.id, { diagnostico: diag, pecas, maoDeObra: mo });
  revalidatePath("/prestador/frotas");
  redirect("/prestador/frotas?enviado=1");
}

export async function concluirParceiroAction(formData: FormData) {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id);
  const id = Number(formData.get("tarefa_id"));
  const t = obterTarefa(id);
  if (t && t.tipo !== "lavacao" && t.aprov_status !== "aprovado") redirect("/prestador/frotas?erro=Aguarde+a+aprovacao+da+locadora");
  concluirNoParceiro(id, s.id, p?.nome ?? "Parceiro");
  revalidatePath("/prestador/frotas");
  redirect("/prestador/frotas?concluido=1");
}

export async function anexarDocumentoPessoaAction(formData: FormData) {
  const s = await exigirSessao("cliente");
  const c = contratoAtivoDoCliente(s.id);
  const nome = String(formData.get("arquivo") ?? "").trim();
  if (c && nome) anexarDocumento({ frotista_id: c.frotista_id, dono_tipo: "pessoa", dono_id: s.id, tipo: String(formData.get("tipo") ?? "Documento"), nome_arquivo: nome, dados: { pessoa_tipo: "cliente" } });
  void parRetiradaDevolucao;
  redirect("/cliente/locacao");
}
