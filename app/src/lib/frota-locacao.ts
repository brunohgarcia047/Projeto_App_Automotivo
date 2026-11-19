// Funções de locadora (Fase 2): entrada do cliente, contrato, pagamento semanal, limite de km,
// manutenção do carro alugado, devolução, entrada de carros de proprietários e extrato.
import { db, agora } from "./db";
import { modeloUnico } from "./referencia";
import { obterCliente } from "./repo";
import {
  anexarDocumento,
  criarTarefa,
  criarVeiculoFrota,
  criarVinculo,
  criarVistoriaFrota,
  encerrarVinculo,
  mudarStatus,
  obterFrotista,
  obterTarefa,
  obterVeiculoFrota,
  vinculoAtual,
} from "./frota";
import type {
  Contrato,
  Frotista,
  PagamentoSemanal,
  Proprietario,
  SolicitacaoLocacao,
  VeiculoFrota,
} from "./frota-tipos";
import type { Cliente } from "./tipos";

const DIA = 86400000;

function segunda(offsetSemanas: number, base = new Date()): string {
  const d = new Date(base);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow + offsetSemanas * 7);
  return d.toISOString().slice(0, 10);
}

// ---------- Entrada do cliente ----------
export function listarLocadoras(): Frotista[] {
  return (db().prepare("SELECT * FROM frotistas WHERE tipo = 'locadora' AND ativo = 1 ORDER BY nome").all() as unknown as Frotista[]);
}

export function carrosParaAlugar(frotistaId: number): VeiculoFrota[] {
  return db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? AND status = 'disponivel' AND valor_semanal > 0 ORDER BY valor_semanal, placa").all(frotistaId) as unknown as VeiculoFrota[];
}

export interface SolicitacaoCompleta extends SolicitacaoLocacao {
  cliente: Cliente;
  veiculo: VeiculoFrota | undefined;
  frotista: Frotista;
}

function completarSolicitacao(s: SolicitacaoLocacao): SolicitacaoCompleta {
  return { ...s, cliente: obterCliente(s.cliente_id)!, veiculo: s.veiculo_id ? obterVeiculoFrota(s.veiculo_id) : undefined, frotista: obterFrotista(s.frotista_id)! };
}

export function criarSolicitacao(d: { frotista_id: number; cliente_id: number; veiculo_id: number | null; tipo: SolicitacaoLocacao["tipo"]; documentos: string; codigo?: string; aprovada?: boolean }): number {
  const r = db()
    .prepare("INSERT INTO solicitacoes_locacao (frotista_id, cliente_id, veiculo_id, tipo, status, documentos, motivo, codigo, criado_em, decidido_em) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .run(d.frotista_id, d.cliente_id, d.veiculo_id, d.tipo, d.aprovada ? "aprovada" : "pendente", d.documentos, "", d.codigo ?? "", agora(), d.aprovada ? agora() : null);
  return Number(r.lastInsertRowid);
}

export function listarSolicitacoes(frotistaId: number): SolicitacaoCompleta[] {
  return (db().prepare("SELECT * FROM solicitacoes_locacao WHERE frotista_id = ? ORDER BY CASE status WHEN 'pendente' THEN 0 ELSE 1 END, id DESC").all(frotistaId) as unknown as SolicitacaoLocacao[]).map(completarSolicitacao);
}

export function listarSolicitacoesDoCliente(clienteId: number): SolicitacaoCompleta[] {
  return (db().prepare("SELECT * FROM solicitacoes_locacao WHERE cliente_id = ? ORDER BY id DESC").all(clienteId) as unknown as SolicitacaoLocacao[]).map(completarSolicitacao);
}

export function decidirSolicitacao(id: number, aprovar: boolean, motivo: string, veiculoId: number | null) {
  db()
    .prepare("UPDATE solicitacoes_locacao SET status = ?, motivo = ?, veiculo_id = COALESCE(?, veiculo_id), decidido_em = ? WHERE id = ?")
    .run(aprovar ? "aprovada" : "recusada", motivo, veiculoId, agora(), id);
}

export function obterSolicitacao(id: number): SolicitacaoCompleta | undefined {
  const s = db().prepare("SELECT * FROM solicitacoes_locacao WHERE id = ?").get(id) as unknown as SolicitacaoLocacao | undefined;
  return s ? completarSolicitacao(s) : undefined;
}

// Cliente que chegou direto na locadora: a locadora cadastra e gera link ou QR code para criar a conta no app.
export function criarConvite(d: { frotista_id: number; nome: string; cpf: string; veiculo_id: number | null }): string {
  const codigo = `BALCAO-${d.nome.split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6)}${String(Date.now()).slice(-3)}`;
  db().prepare("INSERT INTO convites_cliente (frotista_id, codigo, nome, cpf, veiculo_id, usado, criado_em) VALUES (?,?,?,?,?,0,?)").run(d.frotista_id, codigo, d.nome, d.cpf, d.veiculo_id, agora());
  return codigo;
}

export function listarConvites(frotistaId: number) {
  return db().prepare("SELECT * FROM convites_cliente WHERE frotista_id = ? ORDER BY id DESC").all(frotistaId) as unknown as { id: number; codigo: string; nome: string; cpf: string; veiculo_id: number | null; usado: number; criado_em: string }[];
}

export function obterConvite(codigo: string) {
  return db().prepare("SELECT * FROM convites_cliente WHERE codigo = ? AND usado = 0").get(codigo.trim()) as unknown as { id: number; frotista_id: number; codigo: string; nome: string; cpf: string; veiculo_id: number | null } | undefined;
}

export function usarConvite(codigo: string, clienteId: number) {
  const c = obterConvite(codigo);
  if (!c) return;
  db().prepare("UPDATE convites_cliente SET usado = 1 WHERE id = ?").run(c.id);
  criarSolicitacao({ frotista_id: c.frotista_id, cliente_id: clienteId, veiculo_id: c.veiculo_id, tipo: "balcao", documentos: "cadastrado pela locadora", aprovada: true });
}

// A placa só é aceita se bater com o carro liberado para aquele CPF.
export function carroLiberadoParaCliente(clienteId: number, placa: string): { ok: true; veiculo: VeiculoFrota; contrato: Contrato | undefined } | { ok: false; motivo: string } {
  const p = placa.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const liberados = db()
    .prepare(
      `SELECT v.* FROM veiculos_frota v WHERE v.id IN (
         SELECT veiculo_id FROM solicitacoes_locacao WHERE cliente_id = ? AND status = 'aprovada' AND veiculo_id IS NOT NULL
         UNION SELECT veiculo_id FROM contratos WHERE cliente_id = ? AND status <> 'encerrado')`
    )
    .all(clienteId, clienteId) as unknown as VeiculoFrota[];
  if (liberados.length === 0) return { ok: false, motivo: "Nenhum carro liberado para o seu CPF. Peça a liberação à locadora." };
  const v = liberados.find((x) => x.placa.replace(/[^A-Z0-9]/g, "") === p);
  if (!v) return { ok: false, motivo: "Esta placa não bate com o carro liberado para o seu CPF." };
  const contrato = db().prepare("SELECT * FROM contratos WHERE cliente_id = ? AND veiculo_id = ? AND status <> 'encerrado' ORDER BY id DESC LIMIT 1").get(clienteId, v.id) as unknown as Contrato | undefined;
  return { ok: true, veiculo: v, contrato };
}

// ---------- Contrato (papel; PDF escaneado libera o vínculo) ----------
export interface ContratoCompleto extends Contrato {
  cliente: Cliente;
  veiculo: VeiculoFrota;
}

function completarContrato(c: Contrato): ContratoCompleto {
  return { ...c, cliente: obterCliente(c.cliente_id)!, veiculo: obterVeiculoFrota(c.veiculo_id)! };
}

export function criarContrato(d: { frotista_id: number; cliente_id: number; veiculo_id: number; valor_semanal: number }): number {
  const r = db()
    .prepare("INSERT INTO contratos (frotista_id, cliente_id, veiculo_id, pdf_nome, status, inicio, valor_semanal, criado_em) VALUES (?,?,?,'','aguardando_pdf',?,?,?)")
    .run(d.frotista_id, d.cliente_id, d.veiculo_id, agora().slice(0, 10), d.valor_semanal, agora());
  return Number(r.lastInsertRowid);
}

export function obterContrato(id: number): ContratoCompleto | undefined {
  const c = db().prepare("SELECT * FROM contratos WHERE id = ?").get(id) as unknown as Contrato | undefined;
  return c ? completarContrato(c) : undefined;
}

export function listarContratos(frotistaId: number, busca = ""): ContratoCompleto[] {
  const t = `%${busca.toUpperCase()}%`;
  return (db()
    .prepare(
      `SELECT c.* FROM contratos c JOIN clientes cl ON cl.id = c.cliente_id JOIN veiculos_frota v ON v.id = c.veiculo_id
       WHERE c.frotista_id = ? AND (upper(cl.nome) LIKE ? OR upper(cl.documento) LIKE ? OR upper(v.placa) LIKE ?) ORDER BY c.id DESC`
    )
    .all(frotistaId, t, t, t) as unknown as Contrato[]).map(completarContrato);
}

export function contratoAtivoDoCliente(clienteId: number): ContratoCompleto | undefined {
  const c = db().prepare("SELECT * FROM contratos WHERE cliente_id = ? AND status <> 'encerrado' ORDER BY id DESC LIMIT 1").get(clienteId) as unknown as Contrato | undefined;
  return c ? completarContrato(c) : undefined;
}

// O vínculo do carro só é liberado depois que o PDF do contrato for anexado.
export function anexarPdfContrato(contratoId: number, nomePdf: string, responsavel: string): boolean {
  const c = obterContrato(contratoId);
  if (!c || !nomePdf.toLowerCase().endsWith(".pdf")) return false;
  db().prepare("UPDATE contratos SET pdf_nome = ?, status = 'ativo' WHERE id = ?").run(nomePdf, contratoId);
  anexarDocumento({ frotista_id: c.frotista_id, dono_tipo: "contrato", dono_id: contratoId, tipo: "Contrato assinado (PDF escaneado)", nome_arquivo: nomePdf });
  anexarDocumento({ frotista_id: c.frotista_id, dono_tipo: "pessoa", dono_id: c.cliente_id, tipo: "Documento do locatário", nome_arquivo: `docs-${c.cliente.nome.split(" ")[0].toLowerCase()}.pdf`, dados: { pessoa_tipo: "cliente" } });
  criarVinculo({ veiculo_id: c.veiculo_id, tipo: "continuo", pessoa_tipo: "cliente", pessoa_id: c.cliente_id, pessoa_nome: c.cliente.nome, contrato_id: contratoId }, responsavel);
  garantirPagamentos(contratoId);
  return true;
}

// Depois de liberado, o cliente digita a placa e o app puxa os dados do carro para a conta dele.
export function puxarCarroParaCliente(clienteId: number, veiculoFrotaId: number): number {
  const ja = db().prepare("SELECT id FROM veiculos WHERE cliente_id = ? AND veiculo_frota_id = ? AND encerrado = 0").get(clienteId, veiculoFrotaId) as { id: number } | undefined;
  if (ja) return ja.id;
  const v = obterVeiculoFrota(veiculoFrotaId)!;
  const r = db()
    .prepare("INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, porte, km_atual, documento_conferido, certificado, veiculo_frota_id, encerrado, criado_em) VALUES (?,?,?,?,?,?,?,1,0,?,0,?)")
    .run(clienteId, v.placa, v.marca, v.modelo, v.ano, "hatch", v.km_atual, v.id, agora());
  return Number(r.lastInsertRowid);
}

// ---------- Pagamento semanal (Pix fora do app, comprovante anexado) ----------
export function garantirPagamentos(contratoId: number) {
  const c = obterContrato(contratoId);
  if (!c || c.status !== "ativo") return;
  for (const sem of [segunda(0), segunda(1)]) {
    const existe = db().prepare("SELECT 1 FROM pagamentos_semanais WHERE contrato_id = ? AND semana = ?").get(contratoId, sem);
    if (!existe) db().prepare("INSERT INTO pagamentos_semanais (contrato_id, semana, valor, vencimento, status) VALUES (?,?,?,?,'vermelho')").run(contratoId, sem, c.valor_semanal, sem);
  }
}

export interface PagamentoCompleto extends PagamentoSemanal {
  contrato: ContratoCompleto;
  atrasado: boolean;
  vencePerto: boolean;
}

function completarPagamento(p: PagamentoSemanal): PagamentoCompleto {
  const hoje = new Date().toISOString().slice(0, 10);
  const amanha = new Date(Date.now() + DIA).toISOString().slice(0, 10);
  return {
    ...p,
    contrato: obterContrato(p.contrato_id)!,
    atrasado: p.status !== "verde" && p.vencimento < hoje,
    vencePerto: p.status !== "verde" && (p.vencimento === hoje || p.vencimento === amanha),
  };
}

export function listarPagamentosFrota(frotistaId: number): PagamentoCompleto[] {
  for (const c of db().prepare("SELECT id FROM contratos WHERE frotista_id = ? AND status = 'ativo'").all(frotistaId) as { id: number }[]) garantirPagamentos(c.id);
  return (db()
    .prepare("SELECT p.* FROM pagamentos_semanais p JOIN contratos c ON c.id = p.contrato_id WHERE c.frotista_id = ? ORDER BY p.vencimento DESC, p.id DESC")
    .all(frotistaId) as unknown as PagamentoSemanal[]).map(completarPagamento);
}

export function listarPagamentosDoCliente(clienteId: number): PagamentoCompleto[] {
  const c = contratoAtivoDoCliente(clienteId);
  if (c) garantirPagamentos(c.id);
  return (db()
    .prepare("SELECT p.* FROM pagamentos_semanais p JOIN contratos c ON c.id = p.contrato_id WHERE c.cliente_id = ? ORDER BY p.vencimento DESC, p.id DESC")
    .all(clienteId) as unknown as PagamentoSemanal[]).map(completarPagamento);
}

export function enviarComprovante(pagamentoId: number, clienteId: number, arquivo: string): boolean {
  const p = db().prepare("SELECT p.* FROM pagamentos_semanais p JOIN contratos c ON c.id = p.contrato_id WHERE p.id = ? AND c.cliente_id = ?").get(pagamentoId, clienteId) as unknown as PagamentoSemanal | undefined;
  if (!p || p.status === "verde" || !arquivo) return false;
  db().prepare("UPDATE pagamentos_semanais SET status = 'amarelo', comprovante = ?, motivo_recusa = '' WHERE id = ?").run(arquivo, pagamentoId);
  return true;
}

// O funcionário confere: aprova (verde) ou recusa (volta a vermelho, com o motivo para o motorista).
export function conferirPagamento(id: number, aprovar: boolean, motivo: string, responsavel: string) {
  if (aprovar) db().prepare("UPDATE pagamentos_semanais SET status = 'verde', motivo_recusa = '', conferido_por = ?, conferido_em = ? WHERE id = ?").run(responsavel, agora(), id);
  else db().prepare("UPDATE pagamentos_semanais SET status = 'vermelho', motivo_recusa = ?, conferido_por = ?, conferido_em = ? WHERE id = ?").run(motivo, responsavel, agora(), id);
}

// ---------- Limite de km mensal ----------
export function kmNoMes(veiculoId: number, ym = new Date().toISOString().slice(0, 7)): number {
  const inicioMes = `${ym}-01`;
  const antes = db().prepare("SELECT km FROM km_frota WHERE veiculo_id = ? AND data < ? ORDER BY data DESC, id DESC LIMIT 1").get(veiculoId, inicioMes) as { km: number } | undefined;
  const primeiro = db().prepare("SELECT km FROM km_frota WHERE veiculo_id = ? AND data >= ? ORDER BY data ASC, id ASC LIMIT 1").get(veiculoId, inicioMes) as { km: number } | undefined;
  const ultimo = db().prepare("SELECT km FROM km_frota WHERE veiculo_id = ? AND data >= ? ORDER BY km DESC LIMIT 1").get(veiculoId, inicioMes) as { km: number } | undefined;
  const base = antes?.km ?? primeiro?.km ?? 0;
  return Math.max(0, (ultimo?.km ?? base) - base);
}

export interface ResumoLimite {
  kmMes: number;
  limite: number;
  falta: number;
  nivel: 0 | 1 | 2 | 3; // 0 ok, 1 aviso 5.000, 2 aviso 6.500, 3 excedeu
  previsaoMes: number;
  diasParaLimite: number | null;
  excedente: number;
  custoExcedente: number;
}

export function resumoLimiteKm(veiculoId: number, f: Frotista): ResumoLimite {
  const kmMes = kmNoMes(veiculoId);
  const hoje = new Date();
  const dia = Math.max(1, hoje.getDate());
  const diasMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const porDia = kmMes / dia;
  const nivel: ResumoLimite["nivel"] = kmMes > f.limite_km_mensal ? 3 : kmMes >= f.alerta_km_2 ? 2 : kmMes >= f.alerta_km_1 ? 1 : 0;
  const excedente = Math.max(0, kmMes - f.limite_km_mensal);
  return {
    kmMes,
    limite: f.limite_km_mensal,
    falta: Math.max(0, f.limite_km_mensal - kmMes),
    nivel,
    previsaoMes: Math.round(porDia * diasMes),
    diasParaLimite: porDia > 0 && kmMes <= f.limite_km_mensal ? Math.round((f.limite_km_mensal - kmMes) / porDia) : null,
    excedente,
    custoExcedente: Math.round(excedente * f.custo_km_excedente * 100) / 100,
  };
}

// No fim do mês o app calcula o valor excedente de cada motorista para a locadora conferir e cobrar.
export function fechamentoExcedente(frotistaId: number) {
  const f = obterFrotista(frotistaId)!;
  return listarContratos(frotistaId)
    .filter((c) => c.status === "ativo")
    .map((c) => ({ contrato: c, resumo: resumoLimiteKm(c.veiculo_id, f) }));
}

// ---------- Obrigações do locatário (km semanal e vistoria mensal): lembretes e, depois, aviso à locadora ----------
export function obrigacoesDoVeiculo(veiculoId: number) {
  const ultimoKm = db().prepare("SELECT data FROM km_frota WHERE veiculo_id = ? AND origem IN ('foto','digitado') ORDER BY data DESC, id DESC LIMIT 1").get(veiculoId) as { data: string } | undefined;
  const ultimaVist = db().prepare("SELECT data FROM vistorias_frota WHERE veiculo_id = ? AND tipo IN ('mensal','retirada') ORDER BY data DESC LIMIT 1").get(veiculoId) as { data: string } | undefined;
  const dias = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / DIA) : 999);
  const diasKm = dias(ultimoKm?.data);
  const diasVist = dias(ultimaVist?.data);
  return {
    diasKm,
    diasVistoria: diasVist,
    lembreteKm: diasKm >= 7,
    avisoLocadoraKm: diasKm >= 10,
    lembreteVistoria: diasVist >= 30,
    avisoLocadoraVistoria: diasVist >= 33,
  };
}

// ---------- Troca de óleo: aviso ao motorista e escalonamento ao administrativo ----------
export function alertaOleo(v: VeiculoFrota, f: Frotista) {
  // Intervalo do modelo (base de referência) quando existe; senão o intervalo fixo da empresa.
  const modelo = modeloUnico(v.marca, v.modelo, v.ano);
  const doModelo = modelo?.revisao_km ?? null;
  const intervaloKm = doModelo ?? f.intervalo_oleo_km;
  const rodado = v.km_atual - v.km_ultimo_oleo;
  const excesso = rodado - intervaloKm;
  const dataVence = v.data_ultimo_oleo ? new Date(new Date(v.data_ultimo_oleo).getTime() + 180 * DIA) : null;
  const diasAtraso = dataVence ? Math.floor((Date.now() - dataVence.getTime()) / DIA) : 0;
  const motorista = rodado >= intervaloKm - 1000;
  const administrativo = excesso >= 500 || diasAtraso >= 5;
  return { rodado, intervalo: intervaloKm, origem: doModelo ? ("modelo" as const) : ("empresa" as const), faltam: Math.max(0, intervaloKm - rodado), excesso: Math.max(0, excesso), diasAtraso: Math.max(0, diasAtraso), motorista, administrativo };
}

// ---------- Manutenção do carro alugado ----------
export function relatarProblema(d: { frotista_id: number; veiculo_id: number; cliente: Cliente; descricao: string; oficina: "propria" | number }): number {
  const v = obterVeiculoFrota(d.veiculo_id)!;
  const id = criarTarefa({
    frotista_id: d.frotista_id,
    veiculo_id: d.veiculo_id,
    tipo: "relato",
    titulo: `Problema relatado por ${d.cliente.nome.split(" ")[0]}`,
    descricao: d.descricao,
    origem: "relato",
    solicitante: d.cliente.nome,
    espera: true,
  });
  if (d.oficina !== "propria") {
    db().prepare("UPDATE tarefas_frota SET status = 'encaminhada', parceiro_id = ? WHERE id = ?").run(d.oficina, id);
    mudarStatus(v.id, "manutencao", `Problema relatado, agendado em oficina parceira`, d.cliente.nome);
  }
  return id;
}

// A oficina faz o diagnóstico com fotos e envia o orçamento separado em peças e mão de obra.
export function enviarOrcamentoOficina(tarefaId: number, prestadorId: number, d: { diagnostico: string; pecas: number; maoDeObra: number }): boolean {
  const t = obterTarefa(tarefaId);
  if (!t || t.parceiro_id !== prestadorId) return false;
  db().prepare("UPDATE tarefas_frota SET diagnostico = ?, orc_pecas = ?, orc_mao_obra = ?, aprov_status = 'enviado' WHERE id = ?").run(d.diagnostico, d.pecas, d.maoDeObra, tarefaId);
  return true;
}

// A locadora aprova e define quem paga: desgaste fica com a locadora (que depois desconta do proprietário);
// mau uso fica com o motorista, que recebe o valor no app para pagar.
export function decidirOrcamento(tarefaId: number, aprovar: boolean, quemPaga: "locadora" | "motorista", responsavel: string, pecasPelaLocadora: boolean) {
  const t = obterTarefa(tarefaId);
  if (!t) return;
  if (!aprovar) {
    db().prepare("UPDATE tarefas_frota SET aprov_status = 'recusado' WHERE id = ?").run(tarefaId);
    return;
  }
  const total = t.orc_pecas + t.orc_mao_obra;
  db()
    .prepare("UPDATE tarefas_frota SET aprov_status = 'aprovado', quem_paga = ?, desconta_proprietario = ?, valor_motorista = ? WHERE id = ?")
    .run(quemPaga, quemPaga === "locadora" ? 1 : 0, quemPaga === "motorista" ? total : 0, tarefaId);
  // Em oficina parceira, a locadora compra as peças de um lojista com entrega na oficina; a oficina cobra só a mão de obra.
  if (pecasPelaLocadora) db().prepare("UPDATE tarefas_frota SET custo_pecas = ?, custo_mao_obra = ? WHERE id = ?").run(t.orc_pecas, t.orc_mao_obra, tarefaId);
  else db().prepare("UPDATE tarefas_frota SET custo_pecas = 0, custo_mao_obra = ? WHERE id = ?").run(total, tarefaId);
  void responsavel;
}

export function motoristaPagou(tarefaId: number, clienteId: number) {
  const t = obterTarefa(tarefaId);
  if (!t || t.quem_paga !== "motorista") return;
  const v = vinculoAtual(t.veiculo_id);
  if (v && v.pessoa_id === clienteId) db().prepare("UPDATE tarefas_frota SET motorista_pagou = 1 WHERE id = ?").run(tarefaId);
}

// Oficina parceira conclui o serviço (ou a lavação): o carro volta ao pátio ou ao motorista.
export function concluirNoParceiro(tarefaId: number, prestadorId: number, nomeOficina: string): boolean {
  const t = obterTarefa(tarefaId);
  if (!t || t.parceiro_id !== prestadorId || t.status === "concluida") return false;
  db().prepare("UPDATE tarefas_frota SET status = 'concluida', concluido_em = ?, foto_conclusao = 1, km_conclusao = ? WHERE id = ?").run(agora(), t.veiculo.km_atual, tarefaId);
  const aberto = vinculoAtual(t.veiculo_id);
  mudarStatus(t.veiculo_id, aberto ? "com_usuario" : "disponivel", `${t.titulo} concluído em ${nomeOficina}`, nomeOficina);
  return true;
}

export function tarefasAguardandoDecisao(frotistaId: number) {
  return (db().prepare("SELECT id FROM tarefas_frota WHERE frotista_id = ? AND aprov_status = 'enviado' ORDER BY id DESC").all(frotistaId) as { id: number }[]).map((r) => obterTarefa(r.id)!);
}

export function tarefasDeRelato(frotistaId: number) {
  return (db().prepare("SELECT id FROM tarefas_frota WHERE frotista_id = ? AND (origem = 'relato' OR aprov_status <> 'nenhum') AND status <> 'concluida' ORDER BY id DESC").all(frotistaId) as { id: number }[]).map((r) => obterTarefa(r.id)!);
}

// Carro reserva: vínculo temporário ligado à OS (tarefa) do carro principal, com vistorias.
export function liberarCarroReserva(tarefaId: number, reservaId: number, responsavel: string): boolean {
  const t = obterTarefa(tarefaId);
  const reserva = obterVeiculoFrota(reservaId);
  if (!t || !reserva || reserva.status !== "disponivel") return false;
  const principalVinculo = db().prepare("SELECT * FROM vinculos WHERE veiculo_id = ? ORDER BY id DESC LIMIT 1").get(t.veiculo_id) as { pessoa_id: number; pessoa_nome: string; pessoa_tipo: "cliente" | "policial" } | undefined;
  if (!principalVinculo) return false;
  const vin = criarVinculo({ veiculo_id: reservaId, tipo: "temporario", pessoa_tipo: principalVinculo.pessoa_tipo, pessoa_id: principalVinculo.pessoa_id, pessoa_nome: principalVinculo.pessoa_nome, tarefa_id: tarefaId }, responsavel);
  criarVistoriaFrota({ veiculo_id: reservaId, vinculo_id: vin, tipo: "retirada", autor: responsavel, checklist: { frente_ok: true, tras_ok: true, lado_esq_ok: true, lado_dir_ok: true, pneus_ok: true, interior_ok: true, painel_ok: true }, km: reserva.km_atual, observacoes: `Carro reserva da tarefa #${tarefaId}` });
  return true;
}

export function reservasDaTarefa(tarefaId: number) {
  return db().prepare("SELECT v.*, vi.pessoa_nome, vi.inicio, vi.fim FROM vinculos vi JOIN veiculos_frota v ON v.id = vi.veiculo_id WHERE vi.tarefa_id = ? ORDER BY vi.id DESC").all(tarefaId) as unknown as (VeiculoFrota & { pessoa_nome: string; inicio: string; fim: string | null })[];
}

export function carrosDisponiveis(frotistaId: number): VeiculoFrota[] {
  return db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? AND status = 'disponivel' ORDER BY placa").all(frotistaId) as unknown as VeiculoFrota[];
}

// ---------- Devolução, troca e fim de contrato ----------
export type OpcaoLavacao = "nenhuma" | "aqui" | "parceiro";

export function devolverVeiculo(d: {
  veiculo_id: number;
  responsavel: string;
  checklist: Record<string, boolean>;
  km: number;
  observacoes: string;
  lavacao: OpcaoLavacao;
  servicosLavacao: string[];
  parceiro_id?: number | null;
}): { ok: boolean; vistoriaId?: number } {
  const v = obterVeiculoFrota(d.veiculo_id);
  const vin = vinculoAtual(d.veiculo_id);
  if (!v || !vin) return { ok: false };
  const vistoriaId = criarVistoriaFrota({ veiculo_id: d.veiculo_id, vinculo_id: vin.id, tipo: "devolucao", autor: d.responsavel, checklist: d.checklist, km: d.km || v.km_atual, observacoes: d.observacoes });
  encerrarVinculo(vin.id, d.responsavel, null);
  const titulo = d.servicosLavacao.length ? d.servicosLavacao.join(" + ") : "Lavação";
  if (d.lavacao === "aqui") {
    criarTarefa({ frotista_id: v.frotista_id, veiculo_id: v.id, tipo: "lavacao", titulo, descricao: "Pedido na devolução. Lavar aqui.", origem: "devolucao", solicitante: d.responsavel, espera: false });
    mudarStatus(v.id, "lavacao", `Devolução: ${titulo} na oficina própria`, d.responsavel);
  } else if (d.lavacao === "parceiro" && d.parceiro_id) {
    const id = criarTarefa({ frotista_id: v.frotista_id, veiculo_id: v.id, tipo: "lavacao", titulo, descricao: "Pedido na devolução. OS para a lavação parceira, com pedido de busca do carro.", origem: "devolucao", solicitante: d.responsavel });
    db().prepare("UPDATE tarefas_frota SET status = 'encaminhada', parceiro_id = ? WHERE id = ?").run(d.parceiro_id, id);
    mudarStatus(v.id, "lavacao", `Devolução: ${titulo} no parceiro (com busca)`, d.responsavel);
  } else {
    mudarStatus(v.id, "disponivel", "Devolução sem lavação", d.responsavel);
  }
  // O carro some da conta do cliente; o contrato continua até a locadora encerrar ou trocar.
  if (vin.contrato_id) db().prepare("UPDATE veiculos SET encerrado = 1 WHERE veiculo_frota_id = ? AND cliente_id = ?").run(d.veiculo_id, vin.pessoa_id);
  return { ok: true, vistoriaId };
}

// Troca de veículo: devolução e retirada no mesmo atendimento. O contrato continua.
export function trocarVeiculo(d: { contrato_id: number; novo_veiculo_id: number; responsavel: string; checklistDevolucao: Record<string, boolean>; checklistRetirada: Record<string, boolean>; kmDevolucao: number; kmRetirada: number; observacoes: string; lavacao: OpcaoLavacao; parceiro_id?: number | null }): boolean {
  const c = obterContrato(d.contrato_id);
  const novo = obterVeiculoFrota(d.novo_veiculo_id);
  if (!c || !novo || novo.status !== "disponivel" || c.status !== "ativo") return false;
  const r = devolverVeiculo({ veiculo_id: c.veiculo_id, responsavel: d.responsavel, checklist: d.checklistDevolucao, km: d.kmDevolucao, observacoes: d.observacoes, lavacao: d.lavacao, servicosLavacao: ["Lavação"], parceiro_id: d.parceiro_id });
  if (!r.ok) return false;
  db().prepare("UPDATE contratos SET veiculo_id = ?, valor_semanal = CASE WHEN ? > 0 THEN ? ELSE valor_semanal END WHERE id = ?").run(novo.id, novo.valor_semanal, novo.valor_semanal, c.id);
  const vin = criarVinculo({ veiculo_id: novo.id, tipo: "continuo", pessoa_tipo: "cliente", pessoa_id: c.cliente_id, pessoa_nome: c.cliente.nome, contrato_id: c.id }, d.responsavel);
  criarVistoriaFrota({ veiculo_id: novo.id, vinculo_id: vin, tipo: "retirada", autor: d.responsavel, checklist: d.checklistRetirada, km: d.kmRetirada || novo.km_atual, observacoes: "Retirada na troca de veículo." });
  puxarCarroParaCliente(c.cliente_id, novo.id);
  return true;
}

// Fim de contrato: a conta do cliente NÃO é apagada; sai só o vínculo com o carro e com a locadora.
export function encerrarContrato(contratoId: number, responsavel: string) {
  const c = obterContrato(contratoId);
  if (!c) return;
  const vin = vinculoAtual(c.veiculo_id);
  if (vin && vin.contrato_id === contratoId) {
    encerrarVinculo(vin.id, responsavel, "disponivel");
  }
  db().prepare("UPDATE contratos SET status = 'encerrado', fim = ? WHERE id = ?").run(agora().slice(0, 10), contratoId);
  db().prepare("UPDATE veiculos SET encerrado = 1 WHERE veiculo_frota_id = ? AND cliente_id = ?").run(c.veiculo_id, c.cliente_id);
}

// LGPD: opção clara de excluir a conta (anonimiza os dados pessoais).
export function excluirContaCliente(clienteId: number) {
  const c = contratoAtivoDoCliente(clienteId);
  if (c) encerrarContrato(c.id, "Exclusão de conta (LGPD)");
  db().prepare("UPDATE clientes SET nome = 'Conta excluída', telefone = '', email = '', documento = '' WHERE id = ?").run(clienteId);
  db().prepare("UPDATE veiculos SET encerrado = 1 WHERE cliente_id = ?").run(clienteId);
  db().prepare("UPDATE anuncios SET status = 'pausado' WHERE vendedor_id = ? AND status = 'ativo'").run(clienteId);
}

export function aceitaOfertas(clienteId: number): boolean {
  const r = db().prepare("SELECT valor FROM meta WHERE chave = ?").get(`ofertas_${clienteId}`) as { valor: string } | undefined;
  return r?.valor === "1";
}

export function definirOfertas(clienteId: number, aceita: boolean) {
  db().prepare("INSERT OR REPLACE INTO meta (chave, valor) VALUES (?, ?)").run(`ofertas_${clienteId}`, aceita ? "1" : "0");
}

// ---------- Entrada de veículo de proprietário parceiro (IA compara os documentos) ----------
const normNome = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const soDigitos = (s: string) => s.replace(/\D/g, "");
const normPlaca = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export interface DocLido {
  nome?: string;
  cpf?: string;
  placa?: string;
  renavam?: string;
}

// Compara nome, CPF, placa e RENAVAM entre o documento do veículo, o do proprietário e a procuração.
export function compararDocumentos(ref: { nome: string; cpf: string; placa: string; renavam: string }, docs: { veiculo: DocLido; proprietario: DocLido; procuracao: DocLido }): string[] {
  const erros: string[] = [];
  const cmpNome = (onde: string, v?: string) => { if (v !== undefined && v !== "" && normNome(v) !== normNome(ref.nome)) erros.push(`NOME: ${onde} (${v}) difere do proprietário cadastrado (${ref.nome}).`); };
  const cmpCpf = (onde: string, v?: string) => { if (v !== undefined && v !== "" && soDigitos(v) !== soDigitos(ref.cpf)) erros.push(`CPF: ${onde} (${v}) difere do cadastro (${ref.cpf}).`); };
  const cmpPlaca = (onde: string, v?: string) => { if (v !== undefined && v !== "" && normPlaca(v) !== normPlaca(ref.placa)) erros.push(`PLACA: ${onde} (${v}) difere do cadastro (${ref.placa}).`); };
  const cmpRen = (onde: string, v?: string) => { if (v !== undefined && v !== "" && soDigitos(v) !== soDigitos(ref.renavam)) erros.push(`RENAVAM: ${onde} (${v}) difere do cadastro (${ref.renavam}).`); };
  cmpNome("documento do veículo", docs.veiculo.nome); cmpCpf("documento do veículo", docs.veiculo.cpf); cmpPlaca("documento do veículo", docs.veiculo.placa); cmpRen("documento do veículo", docs.veiculo.renavam);
  cmpNome("documento do proprietário", docs.proprietario.nome); cmpCpf("documento do proprietário", docs.proprietario.cpf);
  cmpNome("procuração", docs.procuracao.nome); cmpCpf("procuração", docs.procuracao.cpf); cmpPlaca("procuração", docs.procuracao.placa); cmpRen("procuração", docs.procuracao.renavam);
  return erros;
}

export function listarProprietarios(frotistaId: number): Proprietario[] {
  return db().prepare("SELECT * FROM proprietarios WHERE frotista_id = ? ORDER BY nome").all(frotistaId) as unknown as Proprietario[];
}

export function obterProprietario(id: number): Proprietario | undefined {
  return db().prepare("SELECT * FROM proprietarios WHERE id = ?").get(id) as unknown as Proprietario | undefined;
}

export function listarTodosProprietarios(): (Proprietario & { frotista_nome: string })[] {
  return db().prepare("SELECT p.*, f.nome AS frotista_nome FROM proprietarios p JOIN frotistas f ON f.id = p.frotista_id ORDER BY p.nome").all() as unknown as (Proprietario & { frotista_nome: string })[];
}

export function criarProprietario(frotistaId: number, nome: string, cpf: string, telefone: string): number {
  const r = db().prepare("INSERT INTO proprietarios (frotista_id, nome, cpf, telefone) VALUES (?,?,?,?)").run(frotistaId, nome, cpf, telefone);
  return Number(r.lastInsertRowid);
}

export function registrarEntradaProprietario(d: {
  frotista_id: number;
  proprietario_id: number;
  veiculo: { placa: string; marca: string; modelo: string; ano: number; renavam: string; km: number; valor_semanal: number };
  docs: { veiculo: DocLido; proprietario: DocLido; procuracao: DocLido };
  checklist: Record<string, boolean>;
  observacoes: string;
  responsavel: string;
}): { veiculoId: number; inconsistencias: string[] } {
  const prop = obterProprietario(d.proprietario_id)!;
  const erros = compararDocumentos({ nome: prop.nome, cpf: prop.cpf, placa: d.veiculo.placa, renavam: d.veiculo.renavam }, d.docs);
  const bloqueado = erros.length > 0;
  const id = criarVeiculoFrota(
    { frotista_id: d.frotista_id, proprietario_id: prop.id, placa: d.veiculo.placa, marca: d.veiculo.marca, modelo: d.veiculo.modelo, ano: d.veiculo.ano, renavam: d.veiculo.renavam, km_atual: d.veiculo.km, valor_semanal: d.veiculo.valor_semanal, status: "disponivel" },
    d.responsavel
  );
  criarVistoriaFrota({ veiculo_id: id, vinculo_id: null, tipo: "entrada", autor: d.responsavel, checklist: d.checklist, km: d.veiculo.km, observacoes: d.observacoes });
  anexarDocumento({ frotista_id: d.frotista_id, dono_tipo: "veiculo", dono_id: id, tipo: "Documento do veículo", nome_arquivo: `crlv-${d.veiculo.placa.toLowerCase()}.pdf` });
  anexarDocumento({ frotista_id: d.frotista_id, dono_tipo: "proprietario", dono_id: prop.id, tipo: "Documento do proprietário", nome_arquivo: `doc-${prop.nome.split(" ")[0].toLowerCase()}.pdf` });
  anexarDocumento({ frotista_id: d.frotista_id, dono_tipo: "procuracao", dono_id: id, tipo: "Procuração", nome_arquivo: `procuracao-${d.veiculo.placa.toLowerCase()}.pdf` });
  db().prepare("INSERT INTO entradas_veiculo (veiculo_id, dados, resultado, inconsistencias, criado_em) VALUES (?,?,?,?,?)").run(id, JSON.stringify(d.docs), bloqueado ? "inconsistente" : "ok", JSON.stringify(erros), agora());
  if (bloqueado) mudarStatus(id, "bloqueado", `Inconsistência na entrada: ${erros.join(" ")}`, "Leitura da IA");
  return { veiculoId: id, inconsistencias: erros };
}

export function listarEntradas(frotistaId: number) {
  return (db()
    .prepare("SELECT e.*, v.placa, v.modelo, v.status FROM entradas_veiculo e JOIN veiculos_frota v ON v.id = e.veiculo_id WHERE v.frotista_id = ? ORDER BY e.id DESC")
    .all(frotistaId) as unknown as { id: number; veiculo_id: number; dados: string; resultado: string; inconsistencias: string; criado_em: string; placa: string; modelo: string; status: string }[]);
}

// ---------- Perfil do proprietário: só consulta, extrato semanal ----------
export function carrosDoProprietario(propId: number): VeiculoFrota[] {
  return db().prepare("SELECT * FROM veiculos_frota WHERE proprietario_id = ? ORDER BY placa").all(propId) as unknown as VeiculoFrota[];
}

export interface LinhaExtrato {
  placa: string;
  modelo: string;
  alugado: boolean;
  aluguel: number;
  comissao: number;
  manutencoes: number;
  taxaFixa: number;
  liquido: number;
}

export interface SemanaExtrato {
  semana: string;
  fim: string;
  linhas: LinhaExtrato[];
  total: number;
}

function aplicaTaxaFixa(periodo: Frotista["taxa_fixa_periodo"], semana: string): boolean {
  const d = new Date(semana + "T12:00:00Z");
  if (periodo === "semanal") return true;
  const mesAnterior = new Date(d.getTime() - 7 * DIA).getUTCMonth();
  const primeiraDoMes = d.getUTCMonth() !== mesAnterior;
  if (periodo === "mensal") return primeiraDoMes;
  return primeiraDoMes && [0, 3, 6, 9].includes(d.getUTCMonth());
}

// Aluguel da semana (valor fixo por carro) - comissão da locadora - manutenções - taxa fixa periódica = líquido.
export function extratoProprietario(propId: number, semanas = 4): SemanaExtrato[] {
  const prop = obterProprietario(propId);
  if (!prop) return [];
  const f = obterFrotista(prop.frotista_id)!;
  const carros = carrosDoProprietario(propId);
  const resultado: SemanaExtrato[] = [];
  for (let i = 0; i < semanas; i++) {
    const inicio = segunda(-i);
    const fim = new Date(new Date(inicio + "T00:00:00Z").getTime() + 6 * DIA + 86399000).toISOString();
    const inicioIso = inicio + "T00:00:00.000Z";
    const linhas: LinhaExtrato[] = carros.map((c) => {
      const alugado = !!db().prepare("SELECT 1 FROM vinculos WHERE veiculo_id = ? AND tipo = 'continuo' AND inicio <= ? AND (fim IS NULL OR fim >= ?)").get(c.id, fim, inicioIso);
      const aluguel = alugado ? c.valor_semanal : 0;
      const comissao = Math.round(aluguel * f.comissao_pct * 100) / 100;
      const man = db()
        .prepare("SELECT COALESCE(SUM(custo_mao_obra + custo_pecas),0) AS c FROM tarefas_frota WHERE veiculo_id = ? AND status = 'concluida' AND quem_paga = 'locadora' AND desconta_proprietario = 1 AND concluido_em >= ? AND concluido_em <= ?")
        .get(c.id, inicioIso, fim) as { c: number };
      const taxa = alugado && aplicaTaxaFixa(f.taxa_fixa_periodo, inicio) ? f.taxa_fixa : 0;
      return { placa: c.placa, modelo: `${c.marca} ${c.modelo}`, alugado, aluguel, comissao, manutencoes: man.c, taxaFixa: taxa, liquido: Math.round((aluguel - comissao - man.c - taxa) * 100) / 100 };
    });
    resultado.push({ semana: inicio, fim: fim.slice(0, 10), linhas, total: Math.round(linhas.reduce((s, l) => s + l.liquido, 0) * 100) / 100 });
  }
  return resultado;
}

// ---------- Visão geral da locadora ----------
export function painelLocadora(frotistaId: number) {
  const f = obterFrotista(frotistaId)!;
  const pags = listarPagamentosFrota(frotistaId);
  const contratos = listarContratos(frotistaId).filter((c) => c.status === "ativo");
  const atrasos = contratos.filter((c) => obrigacoesDoVeiculo(c.veiculo_id).avisoLocadoraKm || obrigacoesDoVeiculo(c.veiculo_id).avisoLocadoraVistoria);
  const oleo = db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ?").all(frotistaId) as unknown as VeiculoFrota[];
  const oleoAdmin = oleo.filter((v) => alertaOleo(v, f).administrativo);
  const limite = fechamentoExcedente(frotistaId).filter((x) => x.resumo.nivel >= 2);
  return {
    pagamentos: { vermelho: pags.filter((p) => p.status === "vermelho" && p.atrasado).length, amarelo: pags.filter((p) => p.status === "amarelo").length, verde: pags.filter((p) => p.status === "verde").length },
    solicitacoesPendentes: listarSolicitacoes(frotistaId).filter((s) => s.status === "pendente").length,
    contratosAguardandoPdf: listarContratos(frotistaId).filter((c) => c.status === "aguardando_pdf").length,
    atrasos,
    oleoAdmin,
    limite,
    orcamentosAguardando: tarefasAguardandoDecisao(frotistaId).length,
  };
}

export function veiculosOcupadosCliente(clienteId: number) {
  return db().prepare("SELECT * FROM veiculos WHERE cliente_id = ? AND veiculo_frota_id IS NOT NULL AND encerrado = 0").all(clienteId) as unknown as { id: number; veiculo_frota_id: number }[];
}

export { obterCliente };
