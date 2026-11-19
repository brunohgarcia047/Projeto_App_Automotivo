"use server";

import { redirect } from "next/navigation";
import { lerChecklist } from "@/lib/checklist";
import { ITENS_VISTORIA } from "@/lib/vistoria-itens";
import { definirSenhaFuncionario } from "@/lib/acesso";
import { revalidatePath } from "next/cache";
import { encontrarModelos, registrarDefeitoDaOS, sugerirAjuste, vincularVeiculo } from "@/lib/referencia";
import { exigirDono, exigirFinanceiro, exigirSessao } from "@/lib/sessao";
import {
  adicionarItem,
  adicionarItemDePeca,
  adicionarItemMaoDeObra,
  adicionarServicoPersonalizado,
  alternarAgenda,
  atribuirFuncionario,
  atualizarCategoriaPersonalizada,
  atualizarFuncionario,
  atualizarPrecosPosto,
  atualizarStatusOS,
  criarCampanha,
  criarCategoriaPersonalizada,
  criarContaPagar,
  criarFuncionario,
  criarItemEstoque,
  criarPedidoCompra,
  criarProposta,
  criarVistoria,
  devolverPedidoCompra,
  emitirLaudo,
  estatisticasPrestador,
  iniciarCronometro,
  itemDiagnostico,
  marcarPronta,
  movimentarEstoque,
  obterCategoriaPersonalizada,
  obterChamada,
  obterFuncionario,
  obterItemEstoque,
  obterOS,
  obterPeca,
  pagarConta,
  pararCronometro,
  precoReferenciaAutopeca,
  receberPedidoCompra,
  registrarEntradaVeiculo,
  registrarKm,
  removerItem,
  responderAvaliacao,
  atualizarPerfilPrestador,
  obterPrestador,
  salvarPecaDaAutopeca,
} from "@/lib/repo";
import { numeroConfig } from "@/lib/db";
import { LINHAS_PECA, type GrupoItem, type LinhaPeca, type MotivoRecusa, type TipoCampanha, type TipoPreco } from "@/lib/tipos";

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
  const temOrcamento = os.itens.length > 0 && ["preventiva", "emergencia"].includes(os.tipo);
  atualizarStatusOS(osId, temOrcamento ? "orcamento_aprovado" : "confirmada", { confirmado: true });
  const func = Number(formData.get("funcionario_id"));
  if (func) atribuirFuncionario(osId, func);
  voltar(osId);
}

// Cliente não apareceu no dia combinado: o pedido é cancelado, o valor retido volta inteiro e fica registrado.
export async function registrarFaltaCliente(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const hoje = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  if (!["confirmada", "orcamento_enviado", "orcamento_aprovado"].includes(os.status) || os.data_agendada > hoje) {
    redirect(`/prestador/os/${osId}?erro=So+da+para+registrar+a+falta+depois+do+dia+combinado+e+antes+da+entrada+do+carro`);
  }
  atualizarStatusOS(osId, "cancelada", {
    observacao_prestador: `Cliente não compareceu em ${os.data_agendada}. Valor retido devolvido.`,
    pagamento: os.pagamento === "retido" ? "estornado" : undefined,
  });
  voltar(osId);
}

export async function recusarOS(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const motivo = String(formData.get("motivo") ?? "") as MotivoRecusa;
  const justificativa = String(formData.get("justificativa") ?? "").trim();
  const os = await osDoPrestador(osId);
  if (os.status !== "solicitada") voltar(osId);
  if (!["sem_horario", "orcamento_inconsistente", "nao_faz"].includes(motivo)) {
    redirect(`/prestador/os/${osId}?erro=Informe+o+motivo+da+recusa`);
  }
  if (motivo === "orcamento_inconsistente" && !justificativa) {
    redirect(`/prestador/os/${osId}?erro=Orcamento+inconsistente+exige+justificativa`);
  }
  atualizarStatusOS(osId, "recusada", { motivo_recusa: motivo, observacao_prestador: justificativa || undefined });
  voltar(osId);
}

export async function atribuirFuncionarioAction(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const funcId = Number(formData.get("funcionario_id")) || null;
  if (funcId) {
    const f = obterFuncionario(funcId);
    if (!f || f.prestador_id !== os.prestador_id) voltar(osId);
  }
  atribuirFuncionario(osId, funcId);
  voltar(osId);
}

export async function registrarVistoriaEntrada(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const checklist = lerChecklist(formData, ITENS_VISTORIA);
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

export async function registrarEntrada(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "orcamento_aprovado") voltar(osId);
  if (!os.vistorias.some((v) => v.tipo === "entrada_mecanico") && os.tipo !== "emergencia") {
    redirect(`/prestador/os/${osId}?erro=Faca+a+vistoria+de+entrada+antes+de+registrar+a+entrada`);
  }
  const prazoDias = Number(formData.get("prazo_dias")) || 1;
  registrarEntradaVeiculo(osId, prazoDias);
  voltar(osId);
}

// Cronômetro do mecânico (seção 6.3).
export async function cronometro(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "em_andamento") voltar(osId);
  if (String(formData.get("acao")) === "parar") pararCronometro(osId);
  else iniciarCronometro(osId);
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

export async function abrirRetificacao(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  if (os.status !== "em_andamento") voltar(osId);
  // Permissão (seção 7.3): se a OS está com um funcionário, ele precisa poder aprovar retificação.
  if (os.funcionario && !os.funcionario.pode_aprovar_retificacao) {
    redirect(`/prestador/os/${osId}?erro=${encodeURIComponent(`${os.funcionario.nome} não tem permissão para retificar OS. Peça ao mecânico-chefe.`)}`);
  }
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

// Seção 6.2 passo 7: fim do serviço com fotos; cliente aprova a saída ou registra avaria.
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
  marcarPronta(osId, observacao);
  voltar(osId);
}

export async function alternarAgendaAction() {
  const s = await exigirDono();
  alternarAgenda(s.id);
  revalidatePath("/prestador");
  redirect("/prestador");
}

// ---------- Leilão reverso ----------
export async function enviarProposta(formData: FormData) {
  const s = await exigirDono();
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

// ---------- Aba Outros ----------
export async function proporCategoria(formData: FormData) {
  const s = await exigirDono();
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
  const s = await exigirDono();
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
  const s = await exigirDono();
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

// ---------- Funcionários (seção 7.3) ----------
export async function cadastrarFuncionario(formData: FormData) {
  const s = await exigirDono();
  const nome = String(formData.get("nome") ?? "").trim();
  const senha = String(formData.get("senha") ?? "");
  if (!nome) redirect("/prestador/funcionarios?erro=Informe+o+nome");
  if (senha.length < 6) redirect("/prestador/funcionarios?erro=A+senha+do+funcionario+precisa+ter+pelo+menos+6+caracteres");
  const id = criarFuncionario({
    prestador_id: s.id,
    nome,
    cpf: String(formData.get("cpf") ?? "").trim(),
    celular: String(formData.get("celular") ?? "").trim(),
    funcao: String(formData.get("funcao") ?? "").trim(),
    pode_aprovar_retificacao: formData.get("pode_aprovar_retificacao") === "on",
    pode_vistoriar: formData.get("pode_vistoriar") === "on",
    pode_financeiro: formData.get("pode_financeiro") === "on",
  });
  definirSenhaFuncionario(id, senha);
  revalidatePath("/prestador/funcionarios");
  redirect(`/prestador/funcionarios?novo=${id}`);
}

export async function salvarPermissoes(formData: FormData) {
  const s = await exigirDono();
  const id = Number(formData.get("funcionario_id"));
  atualizarFuncionario(id, s.id, {
    ativo: formData.get("ativo") === "on",
    pode_aprovar_retificacao: formData.get("pode_aprovar_retificacao") === "on",
    pode_vistoriar: formData.get("pode_vistoriar") === "on",
    pode_financeiro: formData.get("pode_financeiro") === "on",
    funcao: String(formData.get("funcao") ?? "").trim(),
  });
  revalidatePath("/prestador/funcionarios");
  redirect("/prestador/funcionarios");
}

// ---------- Estoque (seção 7.2) ----------
export async function adicionarItemEstoque(formData: FormData) {
  const s = await exigirDono();
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) redirect("/prestador/estoque?erro=Informe+o+nome+do+item");
  const linhaBruta = String(formData.get("linha") ?? "");
  const linha = (linhaBruta in LINHAS_PECA ? linhaBruta : null) as LinhaPeca | null;
  const familia = String(formData.get("familia") ?? "").trim();
  const precoVenda = Number(formData.get("preco_venda")) || 0;
  // Seção 6.1: peça do estoque próprio não pode custar mais que a nova na autopeça.
  const ref = precoReferenciaAutopeca(familia, linha);
  if (ref !== null && precoVenda > ref) {
    redirect(`/prestador/estoque?erro=${encodeURIComponent(`Preço de venda acima do da autopeça parceira (R$ ${ref.toFixed(2)}). Ajuste para no máximo esse valor.`)}`);
  }
  criarItemEstoque({
    prestador_id: s.id,
    nome,
    codigo: String(formData.get("codigo") ?? "").trim(),
    marca: String(formData.get("marca") ?? "").trim(),
    linha,
    quantidade: Number(formData.get("quantidade")) || 0,
    unidade: String(formData.get("unidade") ?? "un"),
    custo: Number(formData.get("custo")) || 0,
    preco_venda: precoVenda,
    minimo: Number(formData.get("minimo")) || 0,
    familia,
  });
  revalidatePath("/prestador/estoque");
  redirect("/prestador/estoque");
}

export async function movimentarItemEstoque(formData: FormData) {
  const s = await exigirDono();
  const itemId = Number(formData.get("item_id"));
  const item = obterItemEstoque(itemId);
  if (!item || item.prestador_id !== s.id) redirect("/prestador/estoque");
  const tipo = String(formData.get("tipo")) as "entrada" | "saida" | "ajuste";
  const quantidade = Number(formData.get("quantidade"));
  if (!["entrada", "saida", "ajuste"].includes(tipo) || !(quantidade >= 0)) redirect("/prestador/estoque?erro=Quantidade+invalida");
  movimentarEstoque(itemId, tipo, quantidade, null, String(formData.get("motivo") ?? (tipo === "ajuste" ? "Inventário" : "Manual")));
  revalidatePath("/prestador/estoque");
  redirect("/prestador/estoque");
}

// Inventário: contagem física comparada ao sistema (seção 7.2).
export async function fecharInventario(formData: FormData) {
  const s = await exigirDono();
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith("contagem_")) continue;
    const itemId = Number(k.replace("contagem_", ""));
    const item = obterItemEstoque(itemId);
    const contado = Number(v);
    if (!item || item.prestador_id !== s.id || !Number.isFinite(contado) || v === "") continue;
    if (contado !== item.quantidade) movimentarEstoque(itemId, "ajuste", contado, null, `Inventário: sistema ${item.quantidade}, contado ${contado}`);
  }
  revalidatePath("/prestador/estoque");
  redirect("/prestador/estoque?inventario=ok");
}

// ---------- Compras (seção 7.6) ----------
export async function pedirPeca(formData: FormData) {
  const s = await exigirDono();
  const pecaId = Number(formData.get("peca_id"));
  const quantidade = Math.max(1, Number(formData.get("quantidade")) || 1);
  if (!obterPeca(pecaId)) redirect("/prestador/compras");
  criarPedidoCompra(s.id, pecaId, quantidade);
  revalidatePath("/prestador/compras");
  redirect("/prestador/compras?pedido=1");
}

export async function atualizarPedido(formData: FormData) {
  const s = await exigirDono();
  const id = Number(formData.get("pedido_id"));
  const acao = String(formData.get("acao"));
  if (acao === "receber") receberPedidoCompra(id, s.id);
  if (acao === "devolver") devolverPedidoCompra(id, s.id);
  revalidatePath("/prestador/compras");
  revalidatePath("/prestador/estoque");
  redirect("/prestador/compras");
}

// ---------- Financeiro (seção 7.4) ----------
export async function novaContaPagar(formData: FormData) {
  const s = await exigirFinanceiro();
  const descricao = String(formData.get("descricao") ?? "").trim();
  const valor = Number(formData.get("valor"));
  const vencimento = String(formData.get("vencimento") ?? "");
  if (!descricao || !(valor > 0) || !vencimento) redirect("/prestador/financeiro?erro=Preencha+descricao,+valor+e+vencimento");
  criarContaPagar({ prestador_id: s.id, descricao, valor, vencimento });
  revalidatePath("/prestador/financeiro");
  redirect("/prestador/financeiro");
}

export async function pagarContaAction(formData: FormData) {
  const s = await exigirFinanceiro();
  pagarConta(Number(formData.get("conta_id")), s.id);
  revalidatePath("/prestador/financeiro");
  redirect("/prestador/financeiro");
}

// ---------- Promoções e patrocínio (seção 7.9) ----------
export async function criarCampanhaAction(formData: FormData) {
  const s = await exigirDono();
  const tipo = String(formData.get("tipo") ?? "promocao") as TipoCampanha;
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!titulo) redirect("/prestador/promocoes?erro=Informe+o+titulo");
  if (tipo !== "promocao") {
    const stats = estatisticasPrestador(s.id);
    const minimo = numeroConfig("min_avaliacoes_patrocinio");
    if (stats.totalAvaliacoes < minimo) {
      redirect(`/prestador/promocoes?erro=${encodeURIComponent(`Patrocinar exige pelo menos ${minimo} avaliações. Você tem ${stats.totalAvaliacoes}.`)}`);
    }
  }
  const servicoBruto = String(formData.get("servico_id") ?? "");
  criarCampanha({
    prestador_id: s.id,
    tipo,
    titulo,
    descricao: String(formData.get("descricao") ?? "").trim(),
    servico_id: servicoBruto ? Number(servicoBruto) : null,
    preco_normal: Number(formData.get("preco_normal")) || 0,
    preco_promocional: Number(formData.get("preco_promocional")) || 0,
    lote: Number(formData.get("lote")) || 0,
    orcamento_diario: Number(formData.get("orcamento_diario")) || 0,
  });
  revalidatePath("/prestador/promocoes");
  redirect("/prestador/promocoes?criada=1");
}

// ---------- Avaliações (seção 7.8) ----------
export async function responderAvaliacaoAction(formData: FormData) {
  const s = await exigirDono();
  const id = Number(formData.get("avaliacao_id"));
  const resposta = String(formData.get("resposta") ?? "").trim();
  const contestar = formData.get("contestar") === "on";
  if (!resposta) redirect("/prestador/avaliacoes?erro=Escreva+a+resposta");
  responderAvaliacao(id, s.id, resposta, contestar);
  revalidatePath("/prestador/avaliacoes");
  redirect("/prestador/avaliacoes");
}

// ---------- Posto (seção 8.8) ----------
export async function salvarPrecosPosto(formData: FormData) {
  const s = await exigirSessao("prestador");
  atualizarPrecosPosto(s.id, {
    gasolina: Number(formData.get("gasolina")) || 0,
    etanol: Number(formData.get("etanol")) || 0,
    diesel: Number(formData.get("diesel")) || 0,
    recarga_eletrica: formData.get("recarga_eletrica") === "on",
  });
  revalidatePath("/prestador/posto");
  redirect("/prestador/posto?salvo=1");
}

// ---------- Laudos (seção 8.10) ----------
export async function emitirLaudoAction(formData: FormData) {
  const s = await exigirSessao("prestador");
  const id = Number(formData.get("laudo_id"));
  const resultado = String(formData.get("resultado")) === "reprovado" ? "reprovado" : "aprovado";
  const checklist: Record<string, boolean> = {};
  for (const k of ["estrutura_ok", "pintura_ok", "chassi_ok", "motor_ok", "documentos_ok", "fotos_ok"]) checklist[k] = formData.get(k) === "on";
  emitirLaudo(id, s.id, resultado, checklist, String(formData.get("observacoes") ?? "").trim());
  revalidatePath("/prestador/laudos");
  redirect("/prestador/laudos");
}

// ---------- Perfil do prestador e catálogo da autopeça ----------
export async function salvarPerfilAction(formData: FormData) {
  const s = await exigirDono();
  const valor = Number(formData.get("valor_hora"));
  if (!(valor >= 0) || valor > 2000) redirect("/prestador/perfil?erro=Valor+da+hora+invalido");
  const especialidades = String(formData.get("especialidades") ?? "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
  atualizarPerfilPrestador(s.id, { valor_hora: valor, descricao: String(formData.get("descricao") ?? "").trim().slice(0, 500), especialidades });
  revalidatePath("/prestador/perfil");
  redirect("/prestador/perfil?salvo=1");
}

export async function salvarPecaCatalogoAction(formData: FormData) {
  const s = await exigirDono();
  if (obterPrestador(s.id)?.categoria !== "autopeca") redirect("/prestador");
  const linha = String(formData.get("linha"));
  const familia = String(formData.get("familia") ?? "").trim();
  const marca = String(formData.get("marca") ?? "").trim();
  const preco = Number(formData.get("preco"));
  if (!familia || !marca || !(linha in LINHAS_PECA) || !(preco > 0)) redirect("/prestador/catalogo?erro=Preencha+familia,+marca,+linha+e+preco");
  salvarPecaDaAutopeca(s.id, {
    familia, marca, linha: linha as LinhaPeca, preco,
    codigo: String(formData.get("codigo") ?? "").trim(),
    garantia_meses: Math.max(0, Number(formData.get("garantia_meses")) || 0),
    estoque: Math.max(0, Math.floor(Number(formData.get("estoque")) || 0)),
    seguranca: formData.get("seguranca") === "on" ? 1 : 0,
    prazo_dias: Math.max(0, Math.floor(Number(formData.get("prazo_dias")) || 1)),
  }, Number(formData.get("peca_id")) || undefined);
  revalidatePath("/prestador/catalogo");
  redirect("/prestador/catalogo?salvo=1");
}

// ---------- Base de referência de veículos (na OS) ----------
export async function escolherMotorOSAction(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const refId = String(formData.get("ref_modelo_id") ?? "");
  if (encontrarModelos(os.veiculo.marca, os.veiculo.modelo, os.veiculo.ano).some((m) => m.id === refId)) vincularVeiculo(os.veiculo, refId);
  voltar(osId);
}

export async function sugerirCorrecaoAction(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const s = await exigirSessao("prestador");
  const ref = vincularVeiculo(os.veiculo);
  const valor = String(formData.get("valor") ?? "").trim();
  const motivo = String(formData.get("motivo") ?? "").trim();
  const prova = String(formData.get("prova") ?? "").trim();
  const campo = String(formData.get("campo") ?? "");
  if (!ref) redirect(`/prestador/os/${osId}?erro=Escolha+primeiro+o+motor+do+carro`);
  if (!valor || !prova) redirect(`/prestador/os/${osId}?erro=Informe+o+valor+certo+e+a+prova+(foto+do+manual,+da+etiqueta+ou+da+peca)`);
  sugerirAjuste({ modeloId: ref.id, campo, valorSugerido: valor, motivo, prova, osId, autorTipo: "prestador", autorId: s.funcionario ? -s.funcionario : s.id });
  redirect(`/prestador/os/${osId}?sugestao=1`);
}

export async function registrarDefeitoAction(formData: FormData) {
  const osId = Number(formData.get("os_id"));
  const os = await osDoPrestador(osId);
  const defeito = String(formData.get("defeito") ?? "").trim();
  if (!defeito) redirect(`/prestador/os/${osId}?erro=Descreva+o+defeito`);
  const g = String(formData.get("gravidade"));
  // O defeito é do MODELO: grava com o nome do modelo da base (ex.: "Gol"), não com a versão digitada pelo cliente ("Gol 1.6").
  const refDef = vincularVeiculo(os.veiculo);
  registrarDefeitoDaOS({
    marca: refDef?.marca ?? os.veiculo.marca, modelo: refDef?.modelo ?? os.veiculo.modelo, defeito,
    versoes: String(formData.get("versoes") ?? "").trim(),
    sintoma: String(formData.get("sintoma") ?? "").trim(),
    verificar: String(formData.get("verificar") ?? "").trim(),
    gravidade: (["alta", "media", "baixa"].includes(g) ? g : "media") as "alta" | "media" | "baixa",
    osId,
  });
  redirect(`/prestador/os/${osId}?defeito=1`);
}
