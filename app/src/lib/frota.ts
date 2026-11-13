// Módulo de Frotas, parte comum a todos os frotistas (Fase 1).
// Reaproveita: estoque e pedidos de peças da oficina (repo.ts), vistoria, km e prestadores.
import { db, agora } from "./db";
import { listarPrestadores, listarEstoque, movimentarEstoque, obterItemEstoque, obterPrestador } from "./repo";
import {
  MODULOS_PADRAO,
  PERMISSOES,
  modulosDe,
  type Contestacao,
  type Documento,
  type Frotista,
  type KmFrota,
  type ParceiroFrota,
  type PapelFrota,
  type PecaTarefa,
  type StatusTarefa,
  type StatusVeiculoFrota,
  type TarefaFrota,
  type TipoFrotista,
  type TipoTarefa,
  type TipoVinculo,
  type TipoVistoriaFrota,
  type UsuarioFrota,
  type VeiculoFrota,
  type Vinculo,
  type VistoriaFrota,
  type EventoStatus,
} from "./frota-tipos";
import type { Prestador } from "./tipos";

// ---------- Frotistas ----------
export function listarFrotistas(): Frotista[] {
  return db().prepare("SELECT * FROM frotistas ORDER BY nome").all() as unknown as Frotista[];
}

export function obterFrotista(id: number): Frotista | undefined {
  return db().prepare("SELECT * FROM frotistas WHERE id = ?").get(id) as unknown as Frotista | undefined;
}

export function modulosAtivos(f: Frotista): string[] {
  return modulosDe(f.tipo, f.modulos_extra);
}

export function temModulo(f: Frotista, modulo: string): boolean {
  return modulosAtivos(f).includes(modulo);
}

export function permissoesDe(papel: PapelFrota) {
  return PERMISSOES[papel];
}

export function criarFrotista(d: { nome: string; tipo: TipoFrotista; documento: string; cidade: string; plano: string; mensalidade: number; condicao: string }): number {
  const t = agora();
  const r = db()
    .prepare("INSERT INTO frotistas (nome, tipo, documento, cidade, plano, mensalidade, condicao, criado_em) VALUES (?,?,?,?,?,?,?,?)")
    .run(d.nome, d.tipo, d.documento, d.cidade, d.plano, d.mensalidade, d.condicao, t);
  const id = Number(r.lastInsertRowid);
  // Oficina própria usa o mesmo módulo das oficinas parceiras (prestador de categoria oficina).
  const o = db()
    .prepare(
      `INSERT INTO prestadores (nome, categoria, cidade, telefone, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta_min, agenda_aberta, frotista_id, criado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(`Oficina própria · ${d.nome}`, "oficina", d.cidade, "", -26.9194, -49.0661, 0, 0, 0, "Oficina própria do frotista.", "[]", 10, 1, id, t);
  db().prepare("UPDATE frotistas SET oficina_id = ? WHERE id = ?").run(Number(o.lastInsertRowid), id);
  return id;
}

export function salvarModulosExtra(id: number, extra: Record<string, boolean>) {
  db().prepare("UPDATE frotistas SET modulos_extra = ? WHERE id = ?").run(JSON.stringify(extra), id);
}

export function alternarFrotistaAtivo(id: number) {
  db().prepare("UPDATE frotistas SET ativo = CASE WHEN ativo = 1 THEN 0 ELSE 1 END WHERE id = ?").run(id);
}

export function atualizarConfigFrotista(
  id: number,
  d: Partial<Pick<Frotista, "prazo_liberacao_dias" | "contato_mecanico" | "limite_km_mensal" | "custo_km_excedente" | "comissao_pct" | "taxa_fixa" | "taxa_fixa_periodo" | "alerta_km_1" | "alerta_km_2" | "intervalo_oleo_km" | "gasto_excessivo_pct" | "plano" | "mensalidade" | "condicao">>
) {
  for (const [k, v] of Object.entries(d)) {
    if (v === undefined) continue;
    if (!["prazo_liberacao_dias", "contato_mecanico", "limite_km_mensal", "custo_km_excedente", "comissao_pct", "taxa_fixa", "taxa_fixa_periodo", "alerta_km_1", "alerta_km_2", "intervalo_oleo_km", "gasto_excessivo_pct", "plano", "mensalidade", "condicao"].includes(k)) continue;
    db().prepare(`UPDATE frotistas SET ${k} = ? WHERE id = ?`).run(v as string | number, id);
  }
}

// ---------- Usuários do frotista (logins dos funcionários) ----------
export function listarUsuariosFrota(frotistaId: number): UsuarioFrota[] {
  return db().prepare("SELECT * FROM usuarios_frota WHERE frotista_id = ? ORDER BY ativo DESC, id").all(frotistaId) as unknown as UsuarioFrota[];
}

export function listarTodosUsuariosFrota(): (UsuarioFrota & { frotista_nome: string })[] {
  return db()
    .prepare("SELECT u.*, f.nome AS frotista_nome FROM usuarios_frota u JOIN frotistas f ON f.id = u.frotista_id WHERE f.ativo = 1 AND u.ativo = 1 ORDER BY f.nome, u.papel, u.nome")
    .all() as unknown as (UsuarioFrota & { frotista_nome: string })[];
}

export function obterUsuarioFrota(id: number): UsuarioFrota | undefined {
  return db().prepare("SELECT * FROM usuarios_frota WHERE id = ?").get(id) as unknown as UsuarioFrota | undefined;
}

export function criarUsuarioFrota(d: { frotista_id: number; nome: string; cpf: string; papel: PapelFrota }): number {
  const convite = `FR${d.frotista_id}-${String(Date.now()).slice(-5)}`;
  const r = db()
    .prepare("INSERT INTO usuarios_frota (frotista_id, nome, cpf, papel, ativo, convite, criado_em) VALUES (?,?,?,?,1,?,?)")
    .run(d.frotista_id, d.nome, d.cpf, d.papel, convite, agora());
  return Number(r.lastInsertRowid);
}

export function alternarUsuarioFrota(id: number, frotistaId: number) {
  db().prepare("UPDATE usuarios_frota SET ativo = CASE WHEN ativo = 1 THEN 0 ELSE 1 END WHERE id = ? AND frotista_id = ?").run(id, frotistaId);
}

// ---------- Veículos da frota ----------
export function listarVeiculosFrota(frotistaId: number, status?: StatusVeiculoFrota): VeiculoFrota[] {
  if (status) return db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? AND status = ? ORDER BY placa").all(frotistaId, status) as unknown as VeiculoFrota[];
  return db().prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? ORDER BY placa").all(frotistaId) as unknown as VeiculoFrota[];
}

export function obterVeiculoFrota(id: number): VeiculoFrota | undefined {
  return db().prepare("SELECT * FROM veiculos_frota WHERE id = ?").get(id) as unknown as VeiculoFrota | undefined;
}

export function buscarVeiculoPorPlaca(frotistaId: number, placa: string): VeiculoFrota | undefined {
  return db()
    .prepare("SELECT * FROM veiculos_frota WHERE frotista_id = ? AND upper(replace(placa,'-','')) = ?")
    .get(frotistaId, placa.toUpperCase().replace(/[^A-Z0-9]/g, "")) as unknown as VeiculoFrota | undefined;
}

export function criarVeiculoFrota(
  d: { frotista_id: number; placa: string; marca: string; modelo: string; ano: number; renavam: string; km_atual: number; valor_semanal?: number; proprietario_id?: number | null; status?: StatusVeiculoFrota; status_motivo?: string },
  responsavel: string
): number {
  const t = agora();
  const status = d.status ?? "disponivel";
  const r = db()
    .prepare(
      `INSERT INTO veiculos_frota (frotista_id, proprietario_id, placa, marca, modelo, ano, renavam, km_atual, status, status_motivo, valor_semanal, qr_codigo, km_ultimo_oleo, data_ultimo_oleo, criado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(d.frotista_id, d.proprietario_id ?? null, d.placa.toUpperCase(), d.marca, d.modelo, d.ano, d.renavam, d.km_atual, status, d.status_motivo ?? "", d.valor_semanal ?? 0, "", d.km_atual, t.slice(0, 10), t);
  const id = Number(r.lastInsertRowid);
  db().prepare("UPDATE veiculos_frota SET qr_codigo = ? WHERE id = ?").run(`VTR-${String(id).padStart(4, "0")}`, id);
  db().prepare("INSERT INTO eventos_status (veiculo_id, de, para, motivo, responsavel, data) VALUES (?,?,?,?,?,?)").run(id, "", status, "Entrada na frota", responsavel, t);
  db().prepare("INSERT INTO km_frota (veiculo_id, km, origem, data) VALUES (?,?,?,?)").run(id, d.km_atual, "digitado", t);
  return id;
}

// Status único: muda só por ações no app, com registro de data, hora e responsável.
export function mudarStatus(veiculoId: number, para: StatusVeiculoFrota, motivo: string, responsavel: string) {
  const v = obterVeiculoFrota(veiculoId);
  if (!v || v.status === para) return;
  const t = agora();
  db().prepare("UPDATE veiculos_frota SET status = ?, status_motivo = ? WHERE id = ?").run(para, para === "bloqueado" || para === "aguardando_liberacao" ? motivo : "", veiculoId);
  db().prepare("INSERT INTO eventos_status (veiculo_id, de, para, motivo, responsavel, data) VALUES (?,?,?,?,?,?)").run(veiculoId, v.status, para, motivo, responsavel, t);
}

export function listarEventosStatus(veiculoId: number): EventoStatus[] {
  return db().prepare("SELECT * FROM eventos_status WHERE veiculo_id = ? ORDER BY id DESC").all(veiculoId) as unknown as EventoStatus[];
}

// ---------- Km e previsão ----------
export function registrarKmFrota(veiculoId: number, km: number, origem: KmFrota["origem"]) {
  db().prepare("INSERT INTO km_frota (veiculo_id, km, origem, data) VALUES (?,?,?,?)").run(veiculoId, km, origem, agora());
  db().prepare("UPDATE veiculos_frota SET km_atual = MAX(km_atual, ?) WHERE id = ?").run(km, veiculoId);
}

export function listarKmFrota(veiculoId: number): KmFrota[] {
  return db().prepare("SELECT * FROM km_frota WHERE veiculo_id = ? ORDER BY data DESC, id DESC").all(veiculoId) as unknown as KmFrota[];
}

// Média de km por dia de cada veículo (base das previsões e avisos).
export function mediaKmDia(veiculoId: number): number | null {
  const regs = (db().prepare("SELECT km, data FROM km_frota WHERE veiculo_id = ? AND origem <> 'estimativa' ORDER BY data ASC, id ASC").all(veiculoId) as unknown as { km: number; data: string }[]);
  if (regs.length < 2) return null;
  const primeiro = regs[0];
  const ultimo = regs[regs.length - 1];
  const dias = (new Date(ultimo.data).getTime() - new Date(primeiro.data).getTime()) / 86400000;
  if (dias < 1) return null;
  const media = (ultimo.km - primeiro.km) / dias;
  return media > 0 ? Math.round(media * 10) / 10 : null;
}

export interface PrevisaoItem {
  item: string;
  intervalo_km: number;
  custo_estimado: number;
  alvoKm: number;
  kmFaltam: number;
  diasAteAlvo: number | null;
  dataPrevista: string | null;
  dataPedido: string | null;
  situacao: "pedir_agora" | "em_breve" | "ok";
}

function somarDiasIso(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.round(dias));
  return d.toISOString().slice(0, 10);
}

export function listarPlano(frotistaId: number) {
  return db().prepare("SELECT * FROM plano_manutencao WHERE frotista_id = ? ORDER BY item").all(frotistaId) as unknown as { id: number; frotista_id: number; item: string; intervalo_km: number; custo_estimado: number }[];
}

export function criarItemPlano(frotistaId: number, item: string, intervaloKm: number, custo: number) {
  db().prepare("INSERT INTO plano_manutencao (frotista_id, item, intervalo_km, custo_estimado) VALUES (?,?,?,?)").run(frotistaId, item, intervaloKm, custo);
}

function kmUltimoServico(veiculoId: number, item: string): number {
  // Troca de óleo: vale o último km em que o óleo foi trocado (campo do veículo), além das tarefas concluídas.
  const oleo = item.toLowerCase().includes("óleo") ? (db().prepare("SELECT km_ultimo_oleo AS km FROM veiculos_frota WHERE id = ?").get(veiculoId) as { km: number } | undefined)?.km ?? 0 : 0;
  const r = db()
    .prepare("SELECT MAX(km_conclusao) AS km FROM tarefas_frota WHERE veiculo_id = ? AND status = 'concluida' AND lower(titulo) LIKE ?")
    .get(veiculoId, `%${item.toLowerCase()}%`) as { km: number | null };
  return Math.max(oleo, r.km ?? 0);
}

// Preventiva antecipada: data prevista pelo km médio por dia; data do pedido = prevista - prazo de liberação.
export function previsoesVeiculo(v: VeiculoFrota, f: Frotista): PrevisaoItem[] {
  const media = mediaKmDia(v.id);
  return listarPlano(f.id).map((p) => {
    const ultimo = kmUltimoServico(v.id, p.item);
    const alvo = ultimo > 0 ? ultimo + p.intervalo_km : (Math.floor(v.km_atual / p.intervalo_km) + 1) * p.intervalo_km;
    const faltam = alvo - v.km_atual;
    const dias = media ? Math.max(0, faltam / media) : null;
    const dataPrevista = dias === null ? null : somarDiasIso(dias);
    const dataPedido = dias === null ? null : somarDiasIso(dias - f.prazo_liberacao_dias);
    const hoje = new Date().toISOString().slice(0, 10);
    let situacao: PrevisaoItem["situacao"] = "ok";
    if (dataPedido !== null && dataPedido <= hoje) situacao = "pedir_agora";
    else if (dataPedido !== null && dataPedido <= somarDiasIso(15)) situacao = "em_breve";
    return { item: p.item, intervalo_km: p.intervalo_km, custo_estimado: p.custo_estimado, alvoKm: alvo, kmFaltam: faltam, diasAteAlvo: dias === null ? null : Math.round(dias), dataPrevista, dataPedido, situacao };
  });
}

// ---------- Vínculos ----------
export function vinculoAtual(veiculoId: number): Vinculo | undefined {
  return db().prepare("SELECT * FROM vinculos WHERE veiculo_id = ? AND fim IS NULL ORDER BY id DESC LIMIT 1").get(veiculoId) as unknown as Vinculo | undefined;
}

export function listarVinculos(veiculoId: number): Vinculo[] {
  return db().prepare("SELECT * FROM vinculos WHERE veiculo_id = ? ORDER BY inicio DESC, id DESC").all(veiculoId) as unknown as Vinculo[];
}

export function obterVinculo(id: number): Vinculo | undefined {
  return db().prepare("SELECT * FROM vinculos WHERE id = ?").get(id) as unknown as Vinculo | undefined;
}

export function criarVinculo(
  d: { veiculo_id: number; tipo: TipoVinculo; pessoa_tipo: "cliente" | "policial"; pessoa_id: number; pessoa_nome: string; contrato_id?: number | null; tarefa_id?: number | null },
  responsavel: string
): number {
  const aberto = vinculoAtual(d.veiculo_id);
  if (aberto) encerrarVinculo(aberto.id, responsavel, null);
  const r = db()
    .prepare("INSERT INTO vinculos (veiculo_id, tipo, pessoa_tipo, pessoa_id, pessoa_nome, inicio, fim, contrato_id, tarefa_id, confirmado, criado_por) VALUES (?,?,?,?,?,?,NULL,?,?,0,?)")
    .run(d.veiculo_id, d.tipo, d.pessoa_tipo, d.pessoa_id, d.pessoa_nome, agora(), d.contrato_id ?? null, d.tarefa_id ?? null, responsavel);
  mudarStatus(d.veiculo_id, "com_usuario", `Vínculo ${d.tipo} com ${d.pessoa_nome}`, responsavel);
  return Number(r.lastInsertRowid);
}

export function encerrarVinculo(id: number, responsavel: string, novoStatus: StatusVeiculoFrota | null) {
  const v = obterVinculo(id);
  if (!v || v.fim) return;
  db().prepare("UPDATE vinculos SET fim = ? WHERE id = ?").run(agora(), id);
  if (novoStatus) mudarStatus(v.veiculo_id, novoStatus, `Fim do vínculo com ${v.pessoa_nome}`, responsavel);
}

export function confirmarVinculo(id: number) {
  db().prepare("UPDATE vinculos SET confirmado = 1 WHERE id = ?").run(id);
}

// ---------- Documentos e busca por placa + data + hora ----------
export function anexarDocumento(d: { frotista_id: number; dono_tipo: Documento["dono_tipo"]; dono_id: number; tipo: string; nome_arquivo: string; dados?: Record<string, string> }) {
  db()
    .prepare("INSERT INTO documentos_frota (frotista_id, dono_tipo, dono_id, tipo, nome_arquivo, dados, data) VALUES (?,?,?,?,?,?,?)")
    .run(d.frotista_id, d.dono_tipo, d.dono_id, d.tipo, d.nome_arquivo, JSON.stringify(d.dados ?? {}), agora());
}

export function listarDocumentos(donoTipo: Documento["dono_tipo"], donoId: number): Documento[] {
  return db().prepare("SELECT * FROM documentos_frota WHERE dono_tipo = ? AND dono_id = ? ORDER BY id DESC").all(donoTipo, donoId) as unknown as Documento[];
}

export interface ResultadoBusca {
  veiculo: VeiculoFrota;
  vinculo: Vinculo | undefined;
  documentos: { grupo: string; docs: Documento[] }[];
  vistorias: VistoriaFrota[];
}

// Mostra quem estava com o veículo na data e hora, e junta os documentos prontos para baixar.
// A indicação de multa ao Detran é manual; o app só guarda e encontra os dados.
export function buscarPlacaDataHora(frotistaId: number, placa: string, iso: string): ResultadoBusca | undefined {
  const veiculo = buscarVeiculoPorPlaca(frotistaId, placa);
  if (!veiculo) return undefined;
  const vinculo = db()
    .prepare("SELECT * FROM vinculos WHERE veiculo_id = ? AND inicio <= ? AND (fim IS NULL OR fim >= ?) ORDER BY inicio DESC LIMIT 1")
    .get(veiculo.id, iso, iso) as unknown as Vinculo | undefined;
  const grupos: { grupo: string; docs: Documento[] }[] = [{ grupo: "Veículo", docs: listarDocumentos("veiculo", veiculo.id) }];
  if (vinculo) {
    const doPessoa = (db().prepare("SELECT * FROM documentos_frota WHERE dono_tipo = 'pessoa' AND dono_id = ? AND dados LIKE ? ORDER BY id DESC").all(vinculo.pessoa_id, `%"pessoa_tipo":"${vinculo.pessoa_tipo}"%`) as unknown as Documento[]);
    grupos.push({ grupo: `Motorista/usuário: ${vinculo.pessoa_nome}`, docs: doPessoa });
    if (vinculo.contrato_id) grupos.push({ grupo: "Contrato", docs: listarDocumentos("contrato", vinculo.contrato_id) });
  }
  if (veiculo.proprietario_id) {
    grupos.push({ grupo: "Proprietário e procuração", docs: [...listarDocumentos("proprietario", veiculo.proprietario_id), ...listarDocumentos("procuracao", veiculo.id)] });
  }
  const vistorias = vinculo ? listarVistoriasFrota(veiculo.id).filter((x) => x.vinculo_id === vinculo.id) : [];
  return { veiculo, vinculo, documentos: grupos, vistorias };
}

// ---------- Vistorias com concordância e contestação ----------
export function criarVistoriaFrota(d: {
  veiculo_id: number;
  vinculo_id: number | null;
  tipo: TipoVistoriaFrota;
  autor: string;
  checklist: Record<string, boolean>;
  km: number;
  observacoes: string;
  confirmado_usuario?: boolean;
  fotos?: boolean;
  video?: boolean;
}): number {
  const r = db()
    .prepare("INSERT INTO vistorias_frota (veiculo_id, vinculo_id, tipo, autor, checklist, km, observacoes, confirmado_usuario, fotos, video, data) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .run(d.veiculo_id, d.vinculo_id, d.tipo, d.autor, JSON.stringify(d.checklist), d.km, d.observacoes, d.confirmado_usuario ? 1 : 0, d.fotos === false ? 0 : 1, d.video ? 1 : 0, agora());
  if (d.km > 0) registrarKmFrota(d.veiculo_id, d.km, "vistoria");
  return Number(r.lastInsertRowid);
}

export function listarVistoriasFrota(veiculoId: number): VistoriaFrota[] {
  return db().prepare("SELECT * FROM vistorias_frota WHERE veiculo_id = ? ORDER BY id DESC").all(veiculoId) as unknown as VistoriaFrota[];
}

export function obterVistoriaFrota(id: number): VistoriaFrota | undefined {
  return db().prepare("SELECT * FROM vistorias_frota WHERE id = ?").get(id) as unknown as VistoriaFrota | undefined;
}

export function confirmarVistoriaUsuario(id: number) {
  db().prepare("UPDATE vistorias_frota SET confirmado_usuario = 1 WHERE id = ?").run(id);
}

export function parRetiradaDevolucao(vinculoId: number): { retirada?: VistoriaFrota; devolucao?: VistoriaFrota } {
  const lista = db().prepare("SELECT * FROM vistorias_frota WHERE vinculo_id = ? ORDER BY id").all(vinculoId) as unknown as VistoriaFrota[];
  return {
    retirada: lista.find((v) => v.tipo === "retirada" || v.tipo === "turno_retirada"),
    devolucao: [...lista].reverse().find((v) => v.tipo === "devolucao" || v.tipo === "turno_entrega"),
  };
}

export function criarContestacao(d: { vistoria_id: number; ponto: string; justificativa: string; foto: boolean }) {
  db().prepare("INSERT INTO contestacoes (vistoria_id, ponto, justificativa, foto, status, data) VALUES (?,?,?,?,'aberta',?)").run(d.vistoria_id, d.ponto, d.justificativa, d.foto ? 1 : 0, agora());
}

export function listarContestacoes(vistoriaId: number): Contestacao[] {
  return db().prepare("SELECT * FROM contestacoes WHERE vistoria_id = ? ORDER BY id").all(vistoriaId) as unknown as Contestacao[];
}

export function listarContestacoesAbertas(frotistaId: number): (Contestacao & { veiculo: VeiculoFrota })[] {
  const lista = db()
    .prepare(
      `SELECT c.* FROM contestacoes c JOIN vistorias_frota v ON v.id = c.vistoria_id JOIN veiculos_frota f ON f.id = v.veiculo_id
       WHERE f.frotista_id = ? AND c.status = 'aberta' ORDER BY c.id DESC`
    )
    .all(frotistaId) as unknown as Contestacao[];
  return lista.map((c) => ({ ...c, veiculo: obterVeiculoFrota(obterVistoriaFrota(c.vistoria_id)!.veiculo_id)! }));
}

// O frotista revê e decide. Sem acordo, resolvem fora do app.
export function decidirContestacao(id: number, aceita: boolean, decisao: string, responsavel: string) {
  db().prepare("UPDATE contestacoes SET status = ?, decisao = ?, decidido_por = ? WHERE id = ?").run(aceita ? "aceita" : "recusada", decisao, responsavel, id);
}

// ---------- Parceiros do frotista ----------
export interface ParceiroCompleto extends ParceiroFrota {
  prestador: Prestador | undefined;
}

export function listarParceiros(frotistaId: number): ParceiroCompleto[] {
  return (db().prepare("SELECT * FROM parceiros_frota WHERE frotista_id = ? ORDER BY status, id DESC").all(frotistaId) as unknown as ParceiroFrota[]).map((p) => ({
    ...p,
    prestador: p.prestador_id ? obterPrestador(p.prestador_id) : undefined,
  }));
}

export function prestadoresParaVincular(frotistaId: number): Prestador[] {
  const ja = new Set(listarParceiros(frotistaId).map((p) => p.prestador_id));
  return listarPrestadores().filter((p) => !["autopeca", "posto"].includes(p.categoria) && !ja.has(p.id));
}

export function vincularParceiro(frotistaId: number, prestadorId: number, categoria: string) {
  db().prepare("INSERT INTO parceiros_frota (frotista_id, prestador_id, categoria, status, criado_em) VALUES (?,?,?,'vinculado',?)").run(frotistaId, prestadorId, categoria, agora());
}

export function convidarParceiro(frotistaId: number, nome: string, contato: string, categoria: string) {
  db().prepare("INSERT INTO parceiros_frota (frotista_id, nome_convite, contato_convite, categoria, status, criado_em) VALUES (?,?,?,?,'convidado',?)").run(frotistaId, nome, contato, categoria, agora());
}

export function removerParceiro(id: number, frotistaId: number) {
  db().prepare("DELETE FROM parceiros_frota WHERE id = ? AND frotista_id = ?").run(id, frotistaId);
}

// ---------- Tarefas (fila do mecânico) ----------
export interface TarefaCompleta extends TarefaFrota {
  veiculo: VeiculoFrota;
  pecas: PecaTarefa[];
  parceiro: Prestador | undefined;
  motorista: string;
}

function completarTarefa(t: TarefaFrota): TarefaCompleta {
  const veiculo = obterVeiculoFrota(t.veiculo_id)!;
  const v = vinculoAtual(t.veiculo_id);
  return {
    ...t,
    veiculo,
    pecas: db().prepare("SELECT * FROM pecas_tarefa WHERE tarefa_id = ? ORDER BY id").all(t.id) as unknown as PecaTarefa[],
    parceiro: t.parceiro_id ? obterPrestador(t.parceiro_id) : undefined,
    motorista: v?.pessoa_nome ?? "",
  };
}

export function criarTarefa(d: {
  frotista_id: number;
  veiculo_id: number;
  tipo: TipoTarefa;
  titulo: string;
  descricao?: string;
  prazo?: string;
  espera?: boolean;
  origem?: string;
  solicitante?: string;
  grave?: boolean;
  lat?: number;
  lng?: number;
}): number {
  const r = db()
    .prepare(
      "INSERT INTO tarefas_frota (frotista_id, veiculo_id, tipo, titulo, descricao, prazo, espera, status, origem, solicitante, criado_em, grave, lat, lng) VALUES (?,?,?,?,?,?,?,'pendente',?,?,?,?,?,?)"
    )
    .run(d.frotista_id, d.veiculo_id, d.tipo, d.titulo, d.descricao ?? "", d.prazo ?? "", d.espera ? 1 : 0, d.origem ?? "", d.solicitante ?? "", agora(), d.grave ? 1 : 0, d.lat ?? 0, d.lng ?? 0);
  return Number(r.lastInsertRowid);
}

export function obterTarefa(id: number): TarefaCompleta | undefined {
  const t = db().prepare("SELECT * FROM tarefas_frota WHERE id = ?").get(id) as unknown as TarefaFrota | undefined;
  return t ? completarTarefa(t) : undefined;
}

// Fila única: quem está esperando e PANE no topo, depois por prazo.
export function listarFila(frotistaId: number, incluirConcluidas = false): TarefaCompleta[] {
  const lista = (db()
    .prepare(`SELECT * FROM tarefas_frota WHERE frotista_id = ? ${incluirConcluidas ? "" : "AND status <> 'concluida'"} ORDER BY id DESC`)
    .all(frotistaId) as unknown as TarefaFrota[]).map(completarTarefa);
  const peso = (t: TarefaCompleta) => (t.tipo === "pane" ? 0 : t.espera ? 1 : t.grave ? 2 : 3);
  return lista.sort((a, b) => peso(a) - peso(b) || (a.prazo || "9999").localeCompare(b.prazo || "9999") || b.id - a.id);
}

export function listarTarefasDoVeiculo(veiculoId: number): TarefaCompleta[] {
  return (db().prepare("SELECT * FROM tarefas_frota WHERE veiculo_id = ? ORDER BY id DESC").all(veiculoId) as unknown as TarefaFrota[]).map(completarTarefa);
}

export function listarTarefasDoParceiro(prestadorId: number): TarefaCompleta[] {
  return (db().prepare("SELECT * FROM tarefas_frota WHERE parceiro_id = ? ORDER BY id DESC").all(prestadorId) as unknown as TarefaFrota[]).map(completarTarefa);
}

// Botão Iniciado: o status do veículo muda sozinho.
export function iniciarTarefa(id: number, mecanico: UsuarioFrota) {
  const t = obterTarefa(id);
  if (!t || t.status === "concluida") return;
  db().prepare("UPDATE tarefas_frota SET status = 'iniciada', iniciado_em = COALESCE(iniciado_em, ?), mecanico_id = ? WHERE id = ?").run(agora(), mecanico.id, id);
  mudarStatus(t.veiculo_id, t.tipo === "lavacao" ? "lavacao" : "manutencao", `${t.titulo} iniciado por ${mecanico.nome}`, mecanico.nome);
}

// Botão Concluído (com foto): volta para "com usuário" se há vínculo, senão "disponível".
export function concluirTarefa(id: number, mecanico: UsuarioFrota, d: { foto: boolean; custo_mao_obra: number; troca_oleo: boolean; observacao: string }) {
  const t = obterTarefa(id);
  if (!t || t.status === "concluida" || !d.foto) return false;
  const km = t.veiculo.km_atual;
  db()
    .prepare("UPDATE tarefas_frota SET status = 'concluida', concluido_em = ?, foto_conclusao = 1, custo_mao_obra = ?, mecanico_id = ?, km_conclusao = ?, diagnostico = CASE WHEN ? <> '' THEN ? ELSE diagnostico END WHERE id = ?")
    .run(agora(), d.custo_mao_obra, mecanico.id, km, d.observacao, d.observacao, id);
  if (d.troca_oleo) db().prepare("UPDATE veiculos_frota SET km_ultimo_oleo = ?, data_ultimo_oleo = ? WHERE id = ?").run(km, agora().slice(0, 10), t.veiculo_id);
  const aberto = vinculoAtual(t.veiculo_id);
  // Se o carro é reserva ou principal em OS, o vínculo continua; senão volta ao pátio.
  mudarStatus(t.veiculo_id, aberto ? "com_usuario" : "disponivel", `${t.titulo} concluído por ${mecanico.nome}`, mecanico.nome);
  return true;
}

export function encaminharTarefa(id: number, parceiroPrestadorId: number, responsavel: string) {
  const t = obterTarefa(id);
  if (!t) return;
  db().prepare("UPDATE tarefas_frota SET status = 'encaminhada', parceiro_id = ? WHERE id = ?").run(parceiroPrestadorId, id);
  mudarStatus(t.veiculo_id, "manutencao", `${t.titulo} encaminhado ao parceiro`, responsavel);
}

// Peças usadas descontam do estoque próprio (inclusive a granel, em litros).
export function usarPeca(tarefaId: number, estoqueId: number, quantidade: number, responsavel: string): string | null {
  const t = obterTarefa(tarefaId);
  const item = obterItemEstoque(estoqueId);
  if (!t || !item || !(quantidade > 0)) return "Dados inválidos.";
  const frota = obterFrotista(t.frotista_id);
  if (!frota || item.prestador_id !== frota.oficina_id) return "Item não pertence à oficina própria.";
  if (item.quantidade < quantidade) return `Estoque insuficiente: há ${item.quantidade} ${item.unidade}.`;
  movimentarEstoque(estoqueId, "saida", quantidade, null, `Tarefa #${tarefaId} · ${t.veiculo.placa} (${responsavel})`);
  db().prepare("INSERT INTO pecas_tarefa (tarefa_id, estoque_id, descricao, quantidade, custo) VALUES (?,?,?,?,?)").run(tarefaId, estoqueId, `${item.nome} (${quantidade} ${item.unidade})`, quantidade, item.custo * quantidade);
  recalcularCustoPecas(tarefaId);
  return null;
}

function recalcularCustoPecas(tarefaId: number) {
  const r = db().prepare("SELECT COALESCE(SUM(custo),0) AS c FROM pecas_tarefa WHERE tarefa_id = ?").get(tarefaId) as { c: number };
  db().prepare("UPDATE tarefas_frota SET custo_pecas = ? WHERE id = ?").run(r.c, tarefaId);
}

// O mecânico encomenda peças direto, sem aprovação; aparece no financeiro do administrador, ligado ao carro e à OS.
export function encomendarPecaFrota(d: { tarefa_id: number | null; veiculo_id: number; frotista_id: number; peca_id: number; quantidade: number; entrega_prestador_id?: number | null }) {
  const f = obterFrotista(d.frotista_id);
  const destino = d.entrega_prestador_id ?? f?.oficina_id;
  if (!destino) return;
  db()
    .prepare("INSERT INTO pedidos_compra (prestador_id, peca_id, quantidade, status, os_id, veiculo_frota_id, tarefa_id, criado_em) VALUES (?,?,?,'pedido',NULL,?,?,?)")
    .run(destino, d.peca_id, d.quantidade, d.veiculo_id, d.tarefa_id, agora());
  if (d.tarefa_id) {
    const peca = db().prepare("SELECT preco, familia, marca FROM pecas WHERE id = ?").get(d.peca_id) as { preco: number; familia: string; marca: string };
    db().prepare("INSERT INTO pecas_tarefa (tarefa_id, estoque_id, descricao, quantidade, custo) VALUES (?,?,?,?,?)").run(d.tarefa_id, null, `${peca.familia} · ${peca.marca} (encomendada)`, d.quantidade, peca.preco * d.quantidade);
    recalcularCustoPecas(d.tarefa_id);
  }
}

export interface PedidoFrota {
  id: number;
  peca_id: number;
  quantidade: number;
  status: string;
  criado_em: string;
  veiculo_id: number;
  tarefa_id: number | null;
  placa: string;
  descricao: string;
  valor: number;
}

export function listarPedidosFrota(frotistaId: number): PedidoFrota[] {
  return db()
    .prepare(
      `SELECT p.id, p.peca_id, p.quantidade, p.status, p.criado_em, p.veiculo_frota_id AS veiculo_id, p.tarefa_id, v.placa,
              (pc.familia || ' · ' || pc.marca) AS descricao, (pc.preco * p.quantidade) AS valor
       FROM pedidos_compra p JOIN veiculos_frota v ON v.id = p.veiculo_frota_id JOIN pecas pc ON pc.id = p.peca_id
       WHERE v.frotista_id = ? ORDER BY p.id DESC`
    )
    .all(frotistaId) as unknown as PedidoFrota[];
}

// ---------- Custos e prontuário ----------
export function custoTotalVeiculo(veiculoId: number): number {
  const r = db().prepare("SELECT COALESCE(SUM(custo_mao_obra + custo_pecas),0) AS c FROM tarefas_frota WHERE veiculo_id = ? AND status = 'concluida'").get(veiculoId) as { c: number };
  return r.c;
}

export interface CustoVeiculo {
  veiculo: VeiculoFrota;
  total: number;
  porKm: number | null;
  gastandoDemais: boolean;
}

// Sinaliza veículo gastando demais: custo acima da média da frota somada a uma margem configurável.
export function custosDaFrota(frota: Frotista): CustoVeiculo[] {
  const veiculos = listarVeiculosFrota(frota.id);
  const totais = veiculos.map((v) => custoTotalVeiculo(v.id));
  const comCusto = totais.filter((t) => t > 0);
  const media = comCusto.length ? comCusto.reduce((a, b) => a + b, 0) / comCusto.length : 0;
  return veiculos.map((v, i) => ({
    veiculo: v,
    total: totais[i],
    porKm: v.km_atual > 0 && totais[i] > 0 ? Math.round((totais[i] / v.km_atual) * 1000) / 1000 : null,
    gastandoDemais: comCusto.length >= 3 && totais[i] > media * (1 + frota.gasto_excessivo_pct),
  }));
}

export interface LinhaProntuario {
  tarefa: TarefaCompleta;
  diasParado: number;
  custo: number;
}

export function prontuarioVeiculo(veiculoId: number): LinhaProntuario[] {
  return listarTarefasDoVeiculo(veiculoId)
    .filter((t) => t.status === "concluida")
    .map((t) => ({
      tarefa: t,
      diasParado: t.concluido_em ? Math.max(0, Math.ceil((new Date(t.concluido_em).getTime() - new Date(t.iniciado_em ?? t.criado_em).getTime()) / 86400000)) : 0,
      custo: t.custo_mao_obra + t.custo_pecas,
    }));
}

// ---------- Preventivas viram tarefas na fila ----------
export function gerarTarefasPreventivas(frota: Frotista): number {
  let criadas = 0;
  for (const v of listarVeiculosFrota(frota.id)) {
    for (const p of previsoesVeiculo(v, frota)) {
      if (p.situacao !== "pedir_agora") continue;
      const existe = db()
        .prepare("SELECT 1 FROM tarefas_frota WHERE veiculo_id = ? AND tipo = 'preventiva' AND status <> 'concluida' AND titulo = ?")
        .get(v.id, p.item);
      if (existe) continue;
      criarTarefa({ frotista_id: frota.id, veiculo_id: v.id, tipo: "preventiva", titulo: p.item, descricao: `Preventiva pelo km: alvo ${p.alvoKm.toLocaleString("pt-BR")} km, previsto ${p.dataPrevista ?? "-"}.`, prazo: p.dataPrevista ?? "", origem: "km" });
      criadas++;
    }
  }
  return criadas;
}

// ---------- Resumo do frotista ----------
export function resumoFrota(frota: Frotista) {
  const veiculos = listarVeiculosFrota(frota.id);
  const porStatus: Record<string, number> = {};
  for (const v of veiculos) porStatus[v.status] = (porStatus[v.status] ?? 0) + 1;
  const fila = listarFila(frota.id);
  const custos = custosDaFrota(frota);
  return {
    total: veiculos.length,
    porStatus,
    filaAberta: fila.length,
    espera: fila.filter((t) => t.espera || t.tipo === "pane").length,
    custoTotal: custos.reduce((a, c) => a + c.total, 0),
    gastandoDemais: custos.filter((c) => c.gastandoDemais),
  };
}

export { listarEstoque };
export type { StatusTarefa };
export { MODULOS_PADRAO };
