// Funções de órgão público (Fase 3): policiais, retirada por turno com QR code, PANE, quadro das viaturas,
// vistorias diárias, tempo parado, previsão anual e painel do comando.
import { db, agora } from "./db";
import { conferirSenha, hashSenha } from "./senha";
import {
  criarTarefa,
  criarVinculo,
  criarVistoriaFrota,
  encerrarVinculo,
  listarEventosStatus,
  listarTarefasDoVeiculo,
  listarVeiculosFrota,
  mediaKmDia,
  mudarStatus,
  obterFrotista,
  obterTarefa,
  obterVeiculoFrota,
  previsoesVeiculo,
  vinculoAtual,
  listarPlano,
} from "./frota";
import type { Frotista, Policial, VeiculoFrota, VistoriaFrota } from "./frota-tipos";
import { ITENS_VISTORIA_FROTA } from "./frota-tipos";

const DIA = 86400000;

export function listarPoliciais(frotistaId: number): Policial[] {
  return db().prepare("SELECT * FROM policiais WHERE frotista_id = ? ORDER BY nome").all(frotistaId) as unknown as Policial[];
}

export function obterPolicial(id: number): Policial | undefined {
  return db().prepare("SELECT * FROM policiais WHERE id = ?").get(id) as unknown as Policial | undefined;
}

export function listarTodosPoliciais(): (Policial & { frotista_nome: string })[] {
  return db().prepare("SELECT p.*, f.nome AS frotista_nome FROM policiais p JOIN frotistas f ON f.id = p.frotista_id ORDER BY p.nome").all() as unknown as (Policial & { frotista_nome: string })[];
}

// O comando cadastra os policiais por planilha (importação em lote): uma linha por policial, "nome;registro;cpf".
// Guarda só o necessário: nome, registro e CPF. Cada um recebe um convite para ativar o acesso e criar a senha.
export function importarPoliciais(frotistaId: number, texto: string): { criados: { nome: string; convite: string }[]; ignorados: string[] } {
  const criados: { nome: string; convite: string }[] = [];
  const ignorados: string[] = [];
  let n = db().prepare("SELECT COUNT(*) AS n FROM policiais WHERE frotista_id = ?").get(frotistaId) as { n: number } | undefined;
  let seq = (n?.n ?? 0) + 1;
  for (const linhaBruta of texto.split(/\r?\n/)) {
    const linha = linhaBruta.trim();
    if (!linha) continue;
    const partes = linha.split(/[;\t,]/).map((p) => p.trim());
    const [nome, registro, cpf] = partes;
    if (!nome || !registro || nome.toLowerCase() === "nome") {
      if (nome && nome.toLowerCase() !== "nome") ignorados.push(`${linha} (faltam dados)`);
      continue;
    }
    const existe = db().prepare("SELECT 1 FROM policiais WHERE frotista_id = ? AND registro = ?").get(frotistaId, registro);
    if (existe) {
      ignorados.push(`${nome} (registro ${registro} já cadastrado)`);
      continue;
    }
    const convite = `PM-CONV-${String(100 + seq++)}`;
    db().prepare("INSERT INTO policiais (frotista_id, nome, registro, cpf, ativo, convite, senha_hash, ativado_em, criado_em) VALUES (?,?,?,?,1,?,'',NULL,?)").run(frotistaId, nome, registro, cpf ?? "", convite, agora());
    criados.push({ nome, convite });
  }
  return { criados, ignorados };
}

export function obterPolicialPorConvite(codigo: string): Policial | undefined {
  return db().prepare("SELECT * FROM policiais WHERE convite = ?").get(codigo.trim()) as unknown as Policial | undefined;
}

export function ativarPolicial(codigo: string, senha: string, cpf?: string): boolean {
  const p = obterPolicialPorConvite(codigo);
  if (!p || !p.ativo || p.senha_hash || senha.length < 6) return false;
  db().prepare("UPDATE policiais SET senha_hash = ?, ativado_em = ?, cpf = CASE WHEN cpf = '' THEN ? ELSE cpf END WHERE id = ?").run(hashSenha(senha), agora(), cpf ?? "", p.id);
  return true;
}

export function autenticarPolicial(id: number, senha: string): { ok: boolean; erro?: string } {
  const p = obterPolicial(id);
  if (!p) return { ok: false, erro: "Policial não encontrado." };
  if (!p.ativo) return { ok: false, erro: "Perfil PM desativado pelo comando." };
  if (!p.senha_hash) return { ok: false, erro: `Acesso ainda não ativado. Use o convite ${p.convite} em /ativar.` };
  if (!conferirSenha(senha, p.senha_hash)) return { ok: false, erro: "Senha incorreta." };
  return { ok: true };
}

// Quando o policial sai da corporação, o comando desativa só o perfil PM (o perfil pessoal fica intacto).
export function alternarPolicial(id: number, frotistaId: number) {
  db().prepare("UPDATE policiais SET ativo = CASE WHEN ativo = 1 THEN 0 ELSE 1 END WHERE id = ? AND frotista_id = ?").run(id, frotistaId);
}

export function atualizarContatoMecanico(frotistaId: number, contato: string) {
  db().prepare("UPDATE frotistas SET contato_mecanico = ? WHERE id = ?").run(contato, frotistaId);
}

// ---------- Turno: retirar e entregar ----------
export function viaturaDoPolicial(policialId: number): VeiculoFrota | undefined {
  const v = db().prepare("SELECT * FROM vinculos WHERE pessoa_tipo = 'policial' AND pessoa_id = ? AND fim IS NULL ORDER BY id DESC LIMIT 1").get(policialId) as { veiculo_id: number } | undefined;
  return v ? obterVeiculoFrota(v.veiculo_id) : undefined;
}

export function viaturaPorQr(frotistaId: number, qr: string): VeiculoFrota | undefined {
  return db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? AND upper(qr_codigo) = ?").get(frotistaId, qr.trim().toUpperCase()) as unknown as VeiculoFrota | undefined;
}

// Viatura em manutenção (ou parada) não pode ser retirada pelo QR code.
export function retirarViatura(d: { policial: Policial; qr: string; checklist: Record<string, boolean>; km: number; observacoes: string }): { ok: boolean; erro?: string; veiculoId?: number } {
  if (viaturaDoPolicial(d.policial.id)) return { ok: false, erro: "Você já está com uma viatura. Entregue antes de retirar outra." };
  const v = viaturaPorQr(d.policial.frotista_id, d.qr);
  if (!v) return { ok: false, erro: "QR code não reconhecido." };
  if (v.status === "manutencao") return { ok: false, erro: `Viatura ${v.placa} em manutenção: não pode ser retirada.` };
  if (v.status === "aguardando_liberacao") return { ok: false, erro: `Viatura ${v.placa} parada aguardando liberação: não pode ser retirada.` };
  if (v.status === "bloqueado") return { ok: false, erro: `Viatura ${v.placa} bloqueada: não pode ser retirada.` };
  if (v.status === "lavacao") return { ok: false, erro: `Viatura ${v.placa} em lavação.` };
  if (v.status === "com_usuario") return { ok: false, erro: `Viatura ${v.placa} já está em uso por outro policial.` };
  if (d.km > 0 && d.km < v.km_atual) return { ok: false, erro: `Km menor que o último registrado (${v.km_atual.toLocaleString("pt-BR")}).` };
  const vin = criarVinculo({ veiculo_id: v.id, tipo: "turno", pessoa_tipo: "policial", pessoa_id: d.policial.id, pessoa_nome: d.policial.nome }, d.policial.nome);
  criarVistoriaFrota({ veiculo_id: v.id, vinculo_id: vin, tipo: "turno_retirada", autor: d.policial.nome, checklist: d.checklist, km: d.km || v.km_atual, observacoes: d.observacoes, confirmado_usuario: true });
  db().prepare("UPDATE vinculos SET confirmado = 1 WHERE id = ?").run(vin);
  return { ok: true, veiculoId: v.id };
}

export function entregarViatura(d: { policial: Policial; checklist: Record<string, boolean>; km: number; observacoes: string }): { ok: boolean; erro?: string } {
  const v = viaturaDoPolicial(d.policial.id);
  const vin = v ? vinculoAtual(v.id) : undefined;
  if (!v || !vin) return { ok: false, erro: "Você não está com nenhuma viatura." };
  if (d.km > 0 && d.km < v.km_atual) return { ok: false, erro: `Km menor que o da retirada (${v.km_atual.toLocaleString("pt-BR")}).` };
  criarVistoriaFrota({ veiculo_id: v.id, vinculo_id: vin.id, tipo: "turno_entrega", autor: d.policial.nome, checklist: d.checklist, km: d.km || v.km_atual, observacoes: d.observacoes, confirmado_usuario: true });
  encerrarVinculo(vin.id, d.policial.nome, "disponivel"); // o vínculo de turno se encerra
  return { ok: true };
}

export type TipoProblema = "barulho" | "luz_painel" | "pneu" | "outros";

export const TIPO_PROBLEMA_LABEL: Record<TipoProblema, string> = {
  barulho: "Barulho",
  luz_painel: "Luz acesa no painel",
  pneu: "Pneu",
  outros: "Outros",
};

export function relatarProblemaPolicial(d: { policial: Policial; tipo: TipoProblema; descricao: string }): { ok: boolean; erro?: string } {
  const v = viaturaDoPolicial(d.policial.id);
  if (!v) return { ok: false, erro: "Retire uma viatura para relatar um problema." };
  criarTarefa({ frotista_id: d.policial.frotista_id, veiculo_id: v.id, tipo: "relato", titulo: `${TIPO_PROBLEMA_LABEL[d.tipo]}: relato do turno`, descricao: d.descricao, origem: "relato", solicitante: d.policial.nome, grave: d.tipo === "luz_painel" });
  return { ok: true };
}

// Botão PANE: liga direto para o mecânico do batalhão e registra o chamado (viatura, GPS e horário).
export function acionarPane(d: { policial: Policial; lat: number; lng: number }): { ok: boolean; erro?: string; tarefaId?: number; contato?: string } {
  const v = viaturaDoPolicial(d.policial.id);
  if (!v) return { ok: false, erro: "Retire uma viatura para acionar o PANE." };
  const f = obterFrotista(d.policial.frotista_id)!;
  const id = criarTarefa({ frotista_id: f.id, veiculo_id: v.id, tipo: "pane", titulo: `PANE da viatura ${v.placa}`, descricao: `Chamado de PANE às ${new Date().toLocaleTimeString("pt-BR")}.`, origem: "pane", solicitante: d.policial.nome, grave: true, lat: d.lat, lng: d.lng });
  return { ok: true, tarefaId: id, contato: f.contato_mecanico };
}

// ---------- Quadro kanban do batalhão ----------
export type CorViatura = "verde" | "amarelo" | "vermelho" | "cinza";

export interface CartaoViatura {
  veiculo: VeiculoFrota;
  cor: CorViatura;
  motivo: string;
  motorista: string;
  pane: boolean;
  diasParada: number | null;
  proximas: string[];
}

export function diasNoStatusAtual(veiculoId: number): number {
  const ev = listarEventosStatus(veiculoId)[0];
  return ev ? Math.floor((Date.now() - new Date(ev.data).getTime()) / DIA) : 0;
}

export function quadroViaturas(frota: Frotista): CartaoViatura[] {
  return listarVeiculosFrota(frota.id).map((v) => {
    const vin = vinculoAtual(v.id);
    const pane = listarTarefasDoVeiculo(v.id).some((t) => t.tipo === "pane" && t.status !== "concluida");
    const prox = previsoesVeiculo(v, frota).filter((p) => p.situacao !== "ok");
    let cor: CorViatura = "verde";
    let motivo = "Em condições";
    if (v.status === "aguardando_liberacao") {
      cor = "cinza";
      motivo = v.status_motivo || "Aguardando liberação (licitação)";
    } else if (v.status === "manutencao" || v.status === "bloqueado" || pane) {
      cor = "vermelho";
      motivo = pane ? "PANE em aberto" : v.status === "bloqueado" ? v.status_motivo || "Bloqueada" : v.status_motivo || "Em manutenção";
    } else if (prox.length > 0) {
      cor = "amarelo";
      motivo = `Manutenção próxima: ${prox.map((p) => p.item).join(", ")}`;
    }
    return { veiculo: v, cor, motivo, motorista: vin?.pessoa_nome ?? "", pane, diasParada: cor === "vermelho" || cor === "cinza" ? diasNoStatusAtual(v.id) : null, proximas: prox.map((p) => p.item) };
  });
}

// ---------- Vistorias diárias por viatura e por turno ----------
export interface LinhaVistoriaDiaria {
  vistoria: VistoriaFrota;
  veiculo: VeiculoFrota;
  problemas: string[];
}

export function vistoriasDiarias(frotistaId: number, dias = 3): LinhaVistoriaDiaria[] {
  const desde = new Date(Date.now() - dias * DIA).toISOString();
  const lista = db()
    .prepare(
      `SELECT v.* FROM vistorias_frota v JOIN veiculos_frota f ON f.id = v.veiculo_id
       WHERE f.frotista_id = ? AND v.tipo IN ('turno_retirada','turno_entrega') AND v.data >= ? ORDER BY v.data DESC`
    )
    .all(frotistaId, desde) as unknown as VistoriaFrota[];
  const linhas = lista.map((v) => {
    const check = JSON.parse(v.checklist) as Record<string, boolean>;
    const problemas = ITENS_VISTORIA_FROTA.filter(([k]) => k in check && !check[k]).map(([, r]) => r);
    return { vistoria: v, veiculo: obterVeiculoFrota(v.veiculo_id)!, problemas };
  });
  // Os relatos com problema ficam no topo.
  return linhas.sort((a, b) => Number(b.problemas.length > 0 || !!b.vistoria.observacoes) - Number(a.problemas.length > 0 || !!a.vistoria.observacoes) || b.vistoria.data.localeCompare(a.vistoria.data));
}

// ---------- Comando: tempo parado, previsão anual e resumo ----------
export interface LinhaTempoParado {
  veiculo: VeiculoFrota;
  diasAtual: number;
  etapa: string;
  diasTotal90: number;
}

// Tempo parado por viatura e em qual etapa ela travou.
export function tempoParado(frotistaId: number): LinhaTempoParado[] {
  const linhas: LinhaTempoParado[] = [];
  const desde90 = Date.now() - 90 * DIA;
  for (const v of listarVeiculosFrota(frotistaId)) {
    const eventos = [...listarEventosStatus(v.id)].reverse();
    let total = 0;
    for (let i = 0; i < eventos.length; i++) {
      const e = eventos[i];
      if (!["manutencao", "aguardando_liberacao", "bloqueado"].includes(e.para)) continue;
      const ini = Math.max(new Date(e.data).getTime(), desde90);
      const fim = eventos[i + 1] ? new Date(eventos[i + 1].data).getTime() : Date.now();
      total += Math.max(0, fim - ini);
    }
    const parada = ["manutencao", "aguardando_liberacao", "bloqueado"].includes(v.status);
    if (!parada && total === 0) continue;
    const tarefas = listarTarefasDoVeiculo(v.id).filter((t) => t.status !== "concluida");
    let etapa = "-";
    if (v.status === "aguardando_liberacao") etapa = "Aguardando liberação (licitação)";
    else if (v.status === "bloqueado") etapa = "Bloqueada";
    else if (v.status === "manutencao") {
      const t = tarefas[0];
      etapa = t ? (t.status === "encaminhada" ? "Encaminhada (fora do batalhão)" : t.status === "iniciada" ? "Em reparo no batalhão" : "Aguardando o mecânico iniciar") : "Em manutenção";
    }
    linhas.push({ veiculo: v, diasAtual: parada ? diasNoStatusAtual(v.id) : 0, etapa, diasTotal90: Math.round(total / DIA) });
  }
  return linhas.sort((a, b) => b.diasAtual - a.diasAtual);
}

export interface LinhaPrevisaoAnual {
  item: string;
  quantidade: number;
  custoUnitario: number;
  total: number;
}

// Previsão anual de manutenções e custo estimado, para pedir a verba ao governo.
export function previsaoAnual(frota: Frotista): { itens: LinhaPrevisaoAnual[]; total: number; viaturas: number } {
  const veiculos = listarVeiculosFrota(frota.id);
  const itens = listarPlano(frota.id).map((p) => {
    let qtd = 0;
    for (const v of veiculos) {
      const media = mediaKmDia(v.id) ?? 0;
      const kmFim = v.km_atual + media * 365;
      qtd += Math.max(0, Math.floor(kmFim / p.intervalo_km) - Math.floor(v.km_atual / p.intervalo_km));
    }
    return { item: p.item, quantidade: qtd, custoUnitario: p.custo_estimado, total: qtd * p.custo_estimado };
  });
  return { itens, total: itens.reduce((s, i) => s + i.total, 0), viaturas: veiculos.length };
}

// ---------- Encaminhar para licitação: diagnóstico completo ----------
export function encaminharParaLicitacao(tarefaId: number, d: { diagnostico: string; fotos: boolean; video: boolean; pecas: string[] }, responsavel: string): boolean {
  const t = obterTarefa(tarefaId);
  if (!t || !d.diagnostico) return false;
  const resumo = `${d.diagnostico}${d.fotos ? " [fotos anexadas]" : ""}${d.video ? " [vídeo anexado]" : ""}`;
  db().prepare("UPDATE tarefas_frota SET diagnostico = ?, status = 'encaminhada', parceiro_id = NULL, aprov_status = 'enviado' WHERE id = ?").run(resumo, tarefaId);
  db().prepare("DELETE FROM pecas_tarefa WHERE tarefa_id = ? AND estoque_id IS NULL AND descricao LIKE 'Licitação:%'").run(tarefaId);
  for (const p of d.pecas) if (p.trim()) db().prepare("INSERT INTO pecas_tarefa (tarefa_id, estoque_id, descricao, quantidade, custo) VALUES (?,NULL,?,1,0)").run(tarefaId, `Licitação: ${p.trim()}`);
  mudarStatus(t.veiculo_id, "aguardando_liberacao", `Diagnóstico enviado para a licitação: ${t.titulo}`, responsavel);
  return true;
}

export function resumoComando(frota: Frotista) {
  const veiculos = listarVeiculosFrota(frota.id);
  const porStatus: Record<string, number> = {};
  for (const v of veiculos) porStatus[v.status] = (porStatus[v.status] ?? 0) + 1;
  const quadro = quadroViaturas(frota);
  return {
    total: veiculos.length,
    porStatus,
    porCor: { verde: quadro.filter((q) => q.cor === "verde").length, amarelo: quadro.filter((q) => q.cor === "amarelo").length, vermelho: quadro.filter((q) => q.cor === "vermelho").length, cinza: quadro.filter((q) => q.cor === "cinza").length },
    policiaisAtivos: listarPoliciais(frota.id).filter((p) => p.ativo).length,
    policiaisPendentes: listarPoliciais(frota.id).filter((p) => p.ativo && !p.senha_hash).length,
  };
}
