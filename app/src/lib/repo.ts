// Consultas e gravações no banco. As telas e ações usam só estas funções.
import { db, agora } from "./db";
import { distanciaKm } from "./geo";
import { pontuacaoRanking } from "./ranking";
import type {
  Avaliacao,
  Categoria,
  Cliente,
  ItemOrcamento,
  OrdemServico,
  Peca,
  Prestador,
  RegistroKm,
  Servico,
  StatusOS,
  Veiculo,
  Vistoria,
} from "./tipos";

// ---------- Clientes ----------
export function listarClientes(): Cliente[] {
  return db().prepare("SELECT * FROM clientes ORDER BY nome").all() as unknown as Cliente[];
}

export function obterCliente(id: number): Cliente | undefined {
  return db().prepare("SELECT * FROM clientes WHERE id = ?").get(id) as unknown as Cliente | undefined;
}

export function criarCliente(d: { nome: string; telefone: string; email: string; cidade: string }): number {
  // Protótipo: cidade define coordenadas aproximadas para simular proximidade.
  const coords = coordenadasCidade(d.cidade);
  const r = db()
    .prepare(
      "INSERT INTO clientes (nome, telefone, email, cidade, lat, lng, premium, criado_em) VALUES (?,?,?,?,?,?,0,?)"
    )
    .run(d.nome, d.telefone, d.email, d.cidade, coords.lat, coords.lng, agora());
  return Number(r.lastInsertRowid);
}

function coordenadasCidade(cidade: string): { lat: number; lng: number } {
  const c = cidade.toLowerCase();
  if (c.includes("são josé") || c.includes("sao jose")) return { lat: -27.6136, lng: -48.6366 };
  if (c.includes("palhoça") || c.includes("palhoca")) return { lat: -27.6386, lng: -48.6703 };
  if (c.includes("biguaçu") || c.includes("biguacu")) return { lat: -27.4939, lng: -48.6556 };
  return { lat: -27.5954, lng: -48.548 }; // Florianópolis (padrão)
}

// ---------- Veículos ----------
export function listarVeiculosDoCliente(clienteId: number): Veiculo[] {
  return db().prepare("SELECT * FROM veiculos WHERE cliente_id = ? ORDER BY id").all(clienteId) as unknown as Veiculo[];
}

export function obterVeiculo(id: number): Veiculo | undefined {
  return db().prepare("SELECT * FROM veiculos WHERE id = ?").get(id) as unknown as Veiculo | undefined;
}

export function criarVeiculo(d: {
  cliente_id: number;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  km_atual: number;
}): number {
  const r = db()
    .prepare("INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, km_atual, criado_em) VALUES (?,?,?,?,?,?,?)")
    .run(d.cliente_id, d.placa.toUpperCase(), d.marca, d.modelo, d.ano, d.km_atual, agora());
  const id = Number(r.lastInsertRowid);
  registrarKm(id, d.km_atual, "cliente_foto");
  return id;
}

export function registrarKm(veiculoId: number, km: number, origem: RegistroKm["origem"]) {
  const t = agora();
  db().prepare("INSERT INTO registros_km (veiculo_id, km, origem, data) VALUES (?,?,?,?)").run(veiculoId, km, origem, t);
  db().prepare("UPDATE veiculos SET km_atual = MAX(km_atual, ?) WHERE id = ?").run(km, veiculoId);
}

export function listarKm(veiculoId: number): RegistroKm[] {
  return db().prepare("SELECT * FROM registros_km WHERE veiculo_id = ? ORDER BY data DESC").all(veiculoId) as unknown as RegistroKm[];
}

export function listarVistorias(veiculoId: number): Vistoria[] {
  return db().prepare("SELECT * FROM vistorias WHERE veiculo_id = ? ORDER BY data DESC").all(veiculoId) as unknown as Vistoria[];
}

export function criarVistoria(d: {
  veiculo_id: number;
  tipo: Vistoria["tipo"];
  os_id: number | null;
  checklist: Record<string, boolean>;
  observacoes: string;
}): number {
  const r = db()
    .prepare("INSERT INTO vistorias (veiculo_id, tipo, os_id, checklist, observacoes, data) VALUES (?,?,?,?,?,?)")
    .run(d.veiculo_id, d.tipo, d.os_id, JSON.stringify(d.checklist), d.observacoes, agora());
  return Number(r.lastInsertRowid);
}

// ---------- Prestadores ----------
export function listarPrestadores(categoria?: Categoria): Prestador[] {
  if (categoria) {
    return db().prepare("SELECT * FROM prestadores WHERE categoria = ? ORDER BY nome").all(categoria) as unknown as Prestador[];
  }
  return db().prepare("SELECT * FROM prestadores ORDER BY nome").all() as unknown as Prestador[];
}

export function obterPrestador(id: number): Prestador | undefined {
  return db().prepare("SELECT * FROM prestadores WHERE id = ?").get(id) as unknown as Prestador | undefined;
}

export interface EstatisticasPrestador {
  mediaAvaliacao: number | null;
  totalAvaliacoes: number;
  totalPedidos: number;
  aceitos: number;
  recusados: number;
  concluidos: number;
  taxaAceitacao: number | null;
}

export function estatisticasPrestador(prestadorId: number): EstatisticasPrestador {
  const a = db()
    .prepare("SELECT AVG(nota) AS media, COUNT(*) AS n FROM avaliacoes WHERE prestador_id = ?")
    .get(prestadorId) as { media: number | null; n: number };
  const o = db()
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'recusada' THEN 1 ELSE 0 END) AS recusados,
              SUM(CASE WHEN status = 'concluida' THEN 1 ELSE 0 END) AS concluidos,
              SUM(CASE WHEN status NOT IN ('solicitada','recusada','cancelada') THEN 1 ELSE 0 END) AS aceitos
       FROM ordens WHERE prestador_id = ?`
    )
    .get(prestadorId) as { total: number; recusados: number | null; concluidos: number | null; aceitos: number | null };
  const decididos = (o.aceitos ?? 0) + (o.recusados ?? 0);
  return {
    mediaAvaliacao: a.n > 0 && a.media !== null ? Math.round(a.media * 10) / 10 : null,
    totalAvaliacoes: a.n,
    totalPedidos: o.total,
    aceitos: o.aceitos ?? 0,
    recusados: o.recusados ?? 0,
    concluidos: o.concluidos ?? 0,
    taxaAceitacao: decididos > 0 ? (o.aceitos ?? 0) / decididos : null,
  };
}

export interface PrestadorRanqueado extends Prestador {
  distancia: number;
  stats: EstatisticasPrestador;
  pontuacao: number;
  especialidadesLista: string[];
}

export type OrdenacaoLista = "ranking" | "proximidade" | "avaliacao" | "preco";

export function listarPrestadoresRanqueados(
  cliente: Cliente,
  categoria: Categoria | undefined,
  ordenacao: OrdenacaoLista
): PrestadorRanqueado[] {
  const base = listarPrestadores(categoria);
  const mediasPorCategoria = new Map<string, number>();
  for (const p of base) {
    const lista = base.filter((x) => x.categoria === p.categoria && x.valor_hora > 0);
    const media = lista.length ? lista.reduce((s, x) => s + x.valor_hora, 0) / lista.length : 0;
    mediasPorCategoria.set(p.categoria, media);
  }
  const ranqueados: PrestadorRanqueado[] = base.map((p) => {
    const distancia = distanciaKm(cliente.lat, cliente.lng, p.lat, p.lng);
    const stats = estatisticasPrestador(p.id);
    const pontuacao = pontuacaoRanking({
      mediaAvaliacao: stats.mediaAvaliacao,
      distanciaKm: distancia,
      tempoRespostaMin: p.tempo_resposta_min,
      taxaAceitacao: stats.taxaAceitacao,
      valorHora: p.valor_hora,
      valorHoraMedioCategoria: mediasPorCategoria.get(p.categoria) ?? 0,
      novo: p.novo === 1,
    });
    let especialidadesLista: string[] = [];
    try {
      especialidadesLista = JSON.parse(p.especialidades) as string[];
    } catch {
      especialidadesLista = [];
    }
    return { ...p, distancia: Math.round(distancia * 10) / 10, stats, pontuacao, especialidadesLista };
  });

  const comparar = (a: PrestadorRanqueado, b: PrestadorRanqueado): number => {
    switch (ordenacao) {
      case "proximidade":
        return a.distancia - b.distancia;
      case "avaliacao":
        return (b.stats.mediaAvaliacao ?? 0) - (a.stats.mediaAvaliacao ?? 0);
      case "preco":
        return a.valor_hora - b.valor_hora;
      default:
        return b.pontuacao - a.pontuacao;
    }
  };
  // Patrocinados com qualidade mínima (nota >= 4 ou sem avaliações) vão para o topo.
  const qualificado = (p: PrestadorRanqueado) =>
    p.patrocinado === 1 && (p.stats.mediaAvaliacao === null || p.stats.mediaAvaliacao >= 4);
  const topo = ranqueados.filter(qualificado).sort(comparar);
  const resto = ranqueados.filter((p) => !qualificado(p)).sort(comparar);
  return [...topo, ...resto];
}

// ---------- Serviços e peças ----------
export function listarServicos(categoria?: Categoria): Servico[] {
  if (categoria) {
    return db().prepare("SELECT * FROM servicos WHERE categoria = ? ORDER BY nome").all(categoria) as unknown as Servico[];
  }
  return db().prepare("SELECT * FROM servicos ORDER BY categoria, nome").all() as unknown as Servico[];
}

export function obterServico(id: number): Servico | undefined {
  return db().prepare("SELECT * FROM servicos WHERE id = ?").get(id) as unknown as Servico | undefined;
}

export function listarPecas(): Peca[] {
  return db().prepare("SELECT * FROM pecas ORDER BY nome").all() as unknown as Peca[];
}

export function obterPeca(id: number): Peca | undefined {
  return db().prepare("SELECT * FROM pecas WHERE id = ?").get(id) as unknown as Peca | undefined;
}

// ---------- Ordens de serviço ----------
export interface OSCompleta extends OrdemServico {
  cliente: Cliente;
  veiculo: Veiculo;
  prestador: Prestador;
  servico: Servico | undefined;
  itens: ItemOrcamento[];
  avaliacao: Avaliacao | undefined;
}

function completarOS(os: OrdemServico): OSCompleta {
  return {
    ...os,
    cliente: obterCliente(os.cliente_id)!,
    veiculo: obterVeiculo(os.veiculo_id)!,
    prestador: obterPrestador(os.prestador_id)!,
    servico: os.servico_id ? obterServico(os.servico_id) : undefined,
    itens: listarItens(os.id),
    avaliacao: db().prepare("SELECT * FROM avaliacoes WHERE os_id = ?").get(os.id) as unknown as Avaliacao | undefined,
  };
}

export function obterOS(id: number): OSCompleta | undefined {
  const os = db().prepare("SELECT * FROM ordens WHERE id = ?").get(id) as unknown as OrdemServico | undefined;
  return os ? completarOS(os) : undefined;
}

export function listarOSDoCliente(clienteId: number): OSCompleta[] {
  const lista = db().prepare("SELECT * FROM ordens WHERE cliente_id = ? ORDER BY id DESC").all(clienteId) as unknown as OrdemServico[];
  return lista.map(completarOS);
}

export function listarOSDoVeiculo(veiculoId: number): OSCompleta[] {
  const lista = db().prepare("SELECT * FROM ordens WHERE veiculo_id = ? ORDER BY id DESC").all(veiculoId) as unknown as OrdemServico[];
  return lista.map(completarOS);
}

export function listarOSDoPrestador(prestadorId: number): OSCompleta[] {
  const lista = db().prepare("SELECT * FROM ordens WHERE prestador_id = ? ORDER BY id DESC").all(prestadorId) as unknown as OrdemServico[];
  return lista.map(completarOS);
}

export function listarTodasOS(): OSCompleta[] {
  const lista = db().prepare("SELECT * FROM ordens ORDER BY id DESC").all() as unknown as OrdemServico[];
  return lista.map(completarOS);
}

export function criarOS(d: {
  cliente_id: number;
  veiculo_id: number;
  prestador_id: number;
  servico_id: number | null;
  tipo: "preventiva" | "corretiva";
  descricao: string;
  data_agendada: string;
  origem: "app" | "qr";
}): number {
  const t = agora();
  const r = db()
    .prepare(
      `INSERT INTO ordens (cliente_id, veiculo_id, prestador_id, servico_id, tipo, status, descricao, data_agendada, origem, criado_em, atualizado_em)
       VALUES (?,?,?,?,?,'solicitada',?,?,?,?,?)`
    )
    .run(d.cliente_id, d.veiculo_id, d.prestador_id, d.servico_id, d.tipo, d.descricao, d.data_agendada, d.origem, t, t);
  const id = Number(r.lastInsertRowid);
  // Serviço preventivo com tempo padrão já entra como item de mão de obra.
  if (d.servico_id) {
    const s = obterServico(d.servico_id);
    if (s) {
      adicionarItem({
        os_id: id,
        tipo: "mao_de_obra",
        descricao: s.nome,
        grupo: "defeito",
        quantidade: 1,
        valor_unit: 0,
        horas: s.tempo_padrao_h,
        explicacao_padrao: s.descricao_padrao,
        explicacao_mecanico: "",
      });
    }
  }
  return id;
}

export function atualizarStatusOS(
  id: number,
  status: StatusOS,
  extras: { motivo_recusa?: string | null; observacao_prestador?: string; confirmado?: boolean } = {}
) {
  const t = agora();
  db()
    .prepare(
      `UPDATE ordens SET status = ?, atualizado_em = ?,
         motivo_recusa = COALESCE(?, motivo_recusa),
         observacao_prestador = COALESCE(?, observacao_prestador),
         confirmado_em = CASE WHEN ? = 1 THEN ? ELSE confirmado_em END
       WHERE id = ?`
    )
    .run(status, t, extras.motivo_recusa ?? null, extras.observacao_prestador ?? null, extras.confirmado ? 1 : 0, t, id);
}

export function listarItens(osId: number): ItemOrcamento[] {
  return db().prepare("SELECT * FROM itens_orcamento WHERE os_id = ? ORDER BY grupo, id").all(osId) as unknown as ItemOrcamento[];
}

export function adicionarItem(i: Omit<ItemOrcamento, "id">): number {
  const r = db()
    .prepare(
      `INSERT INTO itens_orcamento (os_id, tipo, descricao, grupo, quantidade, valor_unit, horas, explicacao_padrao, explicacao_mecanico)
       VALUES (?,?,?,?,?,?,?,?,?)`
    )
    .run(i.os_id, i.tipo, i.descricao, i.grupo, i.quantidade, i.valor_unit, i.horas, i.explicacao_padrao, i.explicacao_mecanico);
  return Number(r.lastInsertRowid);
}

export function removerItem(itemId: number, osId: number) {
  db().prepare("DELETE FROM itens_orcamento WHERE id = ? AND os_id = ?").run(itemId, osId);
}

// ---------- Avaliações ----------
export function criarAvaliacao(d: { os_id: number; prestador_id: number; cliente_id: number; nota: number; comentario: string }) {
  db()
    .prepare("INSERT INTO avaliacoes (os_id, prestador_id, cliente_id, nota, comentario, data) VALUES (?,?,?,?,?,?)")
    .run(d.os_id, d.prestador_id, d.cliente_id, d.nota, d.comentario, agora());
}

export function listarAvaliacoesDoPrestador(prestadorId: number): (Avaliacao & { cliente_nome: string })[] {
  return db()
    .prepare(
      `SELECT a.*, c.nome AS cliente_nome FROM avaliacoes a JOIN clientes c ON c.id = a.cliente_id
       WHERE a.prestador_id = ? ORDER BY a.data DESC`
    )
    .all(prestadorId) as unknown as (Avaliacao & { cliente_nome: string })[];
}

// ---------- Alertas de manutenção (motor de manutenção, versão simples) ----------
export interface AlertaManutencao {
  servico: Servico;
  semaforo: "verde" | "amarelo" | "vermelho";
  motivo: string;
}

export function alertasDoVeiculo(veiculo: Veiculo): AlertaManutencao[] {
  // Regra simples: usa o km atual e a última OS concluída daquele serviço.
  const servicos = listarServicos("oficina").filter((s) => s.intervalo_km || s.intervalo_meses);
  const alertas: AlertaManutencao[] = [];
  for (const s of servicos) {
    const ultima = db()
      .prepare(
        `SELECT o.atualizado_em FROM ordens o WHERE o.veiculo_id = ? AND o.servico_id = ? AND o.status = 'concluida'
         ORDER BY o.atualizado_em DESC LIMIT 1`
      )
      .get(veiculo.id, s.id) as { atualizado_em: string } | undefined;
    const kmUltima = ultima
      ? ((db()
          .prepare("SELECT km FROM registros_km WHERE veiculo_id = ? AND data <= ? ORDER BY data DESC LIMIT 1")
          .get(veiculo.id, ultima.atualizado_em) as { km: number } | undefined)?.km ?? 0)
      : 0;
    if (s.intervalo_km) {
      const rodado = veiculo.km_atual - kmUltima;
      const proporcao = rodado / s.intervalo_km;
      if (proporcao >= 1) {
        alertas.push({ servico: s, semaforo: "verde", motivo: `${rodado.toLocaleString("pt-BR")} km desde a última (intervalo ${s.intervalo_km.toLocaleString("pt-BR")} km)` });
      } else if (proporcao >= 0.8) {
        alertas.push({ servico: s, semaforo: "amarelo", motivo: `Faltam ${(s.intervalo_km - rodado).toLocaleString("pt-BR")} km para o intervalo` });
      }
    }
  }
  return alertas;
}

// ---------- Administração ----------
export function resumoAdmin() {
  const n = (sql: string) => (db().prepare(sql).get() as { n: number }).n;
  return {
    clientes: n("SELECT COUNT(*) AS n FROM clientes"),
    veiculos: n("SELECT COUNT(*) AS n FROM veiculos"),
    prestadores: n("SELECT COUNT(*) AS n FROM prestadores"),
    ordens: n("SELECT COUNT(*) AS n FROM ordens"),
    concluidas: n("SELECT COUNT(*) AS n FROM ordens WHERE status = 'concluida'"),
    pendentes: n("SELECT COUNT(*) AS n FROM ordens WHERE status = 'solicitada'"),
    avaliacoes: n("SELECT COUNT(*) AS n FROM avaliacoes"),
  };
}
