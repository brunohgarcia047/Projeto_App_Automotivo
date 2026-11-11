// Consultas e gravações no banco. As telas e ações usam só estas funções.
import { db, agora } from "./db";
import { distanciaKm } from "./geo";
import { pontuacaoRanking } from "./ranking";
import { CONFIG_ORCAMENTO, calcularOrcamento, somarDias } from "./orcamento";
import type {
  Avaliacao,
  Categoria,
  CategoriaPersonalizada,
  Chamada,
  Cliente,
  ItemOrcamento,
  LinhaPeca,
  OrdemServico,
  Peca,
  Porte,
  Prestador,
  Proposta,
  RegistroKm,
  Servico,
  ServicoPeca,
  ServicoPersonalizado,
  StatusCategoriaPersonalizada,
  StatusOS,
  TipoOS,
  TipoVistoria,
  Veiculo,
  Vistoria,
} from "./tipos";
import { CATEGORIAS_RELACIONADAS, LINHA_PADRAO } from "./tipos";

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
  porte: Porte;
  km_atual: number;
  documento_conferido: boolean;
}): number {
  const r = db()
    .prepare(
      "INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, porte, km_atual, documento_conferido, criado_em) VALUES (?,?,?,?,?,?,?,?,?)"
    )
    .run(d.cliente_id, d.placa.toUpperCase(), d.marca, d.modelo, d.ano, d.porte, d.km_atual, d.documento_conferido ? 1 : 0, agora());
  const id = Number(r.lastInsertRowid);
  registrarKm(id, d.km_atual, "cliente_foto");
  return id;
}

export function conferirDocumento(veiculoId: number) {
  db().prepare("UPDATE veiculos SET documento_conferido = 1 WHERE id = ?").run(veiculoId);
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

export function listarVistoriasDaOS(osId: number): Vistoria[] {
  return db().prepare("SELECT * FROM vistorias WHERE os_id = ? ORDER BY data").all(osId) as unknown as Vistoria[];
}

export function criarVistoria(d: {
  veiculo_id: number;
  tipo: TipoVistoria;
  os_id: number | null;
  autor: "cliente" | "prestador";
  checklist: Record<string, boolean>;
  observacoes: string;
}): number {
  const r = db()
    .prepare("INSERT INTO vistorias (veiculo_id, tipo, os_id, autor, checklist, observacoes, data) VALUES (?,?,?,?,?,?,?)")
    .run(d.veiculo_id, d.tipo, d.os_id, d.autor, JSON.stringify(d.checklist), d.observacoes, agora());
  return Number(r.lastInsertRowid);
}

// ---------- Prestadores ----------
export function listarPrestadores(categorias?: Categoria[]): Prestador[] {
  if (categorias && categorias.length) {
    const marcadores = categorias.map(() => "?").join(",");
    return db()
      .prepare(`SELECT * FROM prestadores WHERE categoria IN (${marcadores}) ORDER BY nome`)
      .all(...categorias) as unknown as Prestador[];
  }
  return db().prepare("SELECT * FROM prestadores ORDER BY nome").all() as unknown as Prestador[];
}

export function obterPrestador(id: number): Prestador | undefined {
  return db().prepare("SELECT * FROM prestadores WHERE id = ?").get(id) as unknown as Prestador | undefined;
}

export function especialidadesDe(p: Prestador): string[] {
  try {
    return JSON.parse(p.especialidades) as string[];
  } catch {
    return [];
  }
}

export interface EstatisticasPrestador {
  mediaAvaliacao: number | null;
  totalAvaliacoes: number;
  totalPedidos: number;
  aceitos: number;
  recusados: number;
  concluidos: number;
  atrasados: number;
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
              SUM(CASE WHEN status = 'concluida' AND prazo_entrega <> '' AND substr(atualizado_em, 1, 10) > prazo_entrega THEN 1 ELSE 0 END) AS atrasados,
              SUM(CASE WHEN status NOT IN ('solicitada','recusada','cancelada') THEN 1 ELSE 0 END) AS aceitos
       FROM ordens WHERE prestador_id = ?`
    )
    .get(prestadorId) as { total: number; recusados: number | null; concluidos: number | null; atrasados: number | null; aceitos: number | null };
  const decididos = (o.aceitos ?? 0) + (o.recusados ?? 0);
  return {
    mediaAvaliacao: a.n > 0 && a.media !== null ? Math.round(a.media * 10) / 10 : null,
    totalAvaliacoes: a.n,
    totalPedidos: o.total,
    aceitos: o.aceitos ?? 0,
    recusados: o.recusados ?? 0,
    concluidos: o.concluidos ?? 0,
    atrasados: o.atrasados ?? 0,
    taxaAceitacao: decididos > 0 ? (o.aceitos ?? 0) / decididos : null,
  };
}

export interface PrestadorRanqueado extends Prestador {
  distancia: number;
  stats: EstatisticasPrestador;
  pontuacao: number;
  especialidadesLista: string[];
  estimativa: number | null; // total estimado do serviço escolhido na linha escolhida
  relacionado: boolean; // veio de categoria relacionada (sobreposição)
}

export type OrdenacaoLista = "ranking" | "proximidade" | "avaliacao" | "preco";

export function listarPrestadoresRanqueados(
  cliente: Cliente,
  categoria: Categoria | undefined,
  ordenacao: OrdenacaoLista,
  opcoes: { servicoId?: number; linha?: LinhaPeca } = {}
): PrestadorRanqueado[] {
  const categorias = categoria ? [categoria, ...(CATEGORIAS_RELACIONADAS[categoria] ?? [])] : undefined;
  const base = listarPrestadores(categorias).filter((p) => p.categoria !== "autopeca");
  const mediasPorCategoria = new Map<string, number>();
  for (const p of base) {
    const lista = base.filter((x) => x.categoria === p.categoria && x.valor_hora > 0);
    const media = lista.length ? lista.reduce((s, x) => s + x.valor_hora, 0) / lista.length : 0;
    mediasPorCategoria.set(p.categoria, media);
  }
  const servico = opcoes.servicoId ? obterServico(opcoes.servicoId) : undefined;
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
      atrasos: stats.atrasados,
    });
    const estimativa =
      servico && servico.categoria === p.categoria
        ? estimarServico(servico, opcoes.linha ?? LINHA_PADRAO, p.valor_hora, "app")
        : null;
    return {
      ...p,
      distancia: Math.round(distancia * 10) / 10,
      stats,
      pontuacao,
      especialidadesLista: especialidadesDe(p),
      estimativa,
      relacionado: categoria !== undefined && p.categoria !== categoria,
    };
  });

  const comparar = (a: PrestadorRanqueado, b: PrestadorRanqueado): number => {
    switch (ordenacao) {
      case "proximidade":
        return a.distancia - b.distancia;
      case "avaliacao":
        return (b.stats.mediaAvaliacao ?? 0) - (a.stats.mediaAvaliacao ?? 0);
      case "preco":
        if (a.estimativa !== null && b.estimativa !== null) return a.estimativa - b.estimativa;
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
export function listarServicos(categoria?: Categoria, nivel?: string): Servico[] {
  if (categoria && nivel) {
    return db().prepare("SELECT * FROM servicos WHERE categoria = ? AND nivel = ? ORDER BY nome").all(categoria, nivel) as unknown as Servico[];
  }
  if (categoria) {
    return db().prepare("SELECT * FROM servicos WHERE categoria = ? ORDER BY nome").all(categoria) as unknown as Servico[];
  }
  return db().prepare("SELECT * FROM servicos ORDER BY categoria, nome").all() as unknown as Servico[];
}

export function obterServico(id: number): Servico | undefined {
  return db().prepare("SELECT * FROM servicos WHERE id = ?").get(id) as unknown as Servico | undefined;
}

export function pecasDoServico(servicoId: number): ServicoPeca[] {
  return db().prepare("SELECT * FROM servico_pecas WHERE servico_id = ?").all(servicoId) as unknown as ServicoPeca[];
}

export function listarPecas(): Peca[] {
  return db().prepare("SELECT * FROM pecas WHERE estoque > 0 ORDER BY familia, linha").all() as unknown as Peca[];
}

export function listarFamilias(): string[] {
  return (db().prepare("SELECT DISTINCT familia FROM pecas ORDER BY familia").all() as { familia: string }[]).map((f) => f.familia);
}

export function pecasPorFamilia(familia: string): Peca[] {
  return db().prepare("SELECT * FROM pecas WHERE familia = ? ORDER BY preco DESC").all(familia) as unknown as Peca[];
}

export function obterPeca(id: number): Peca | undefined {
  return db().prepare("SELECT * FROM pecas WHERE id = ?").get(id) as unknown as Peca | undefined;
}

// Escolhe a peça da família na linha pedida; se não houver estoque nessa linha, cai para a próxima disponível.
export function escolherPeca(familia: string, linha: LinhaPeca): Peca | undefined {
  const exata = db()
    .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 LIMIT 1")
    .get(familia, linha) as unknown as Peca | undefined;
  if (exata) return exata;
  const ordem: LinhaPeca[] = ["primeira", "economica", "original", "usada"];
  for (const l of ordem) {
    const p = db()
      .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 LIMIT 1")
      .get(familia, l) as unknown as Peca | undefined;
    if (p) return p;
  }
  return undefined;
}

// Estimativa do serviço para a busca: peças na linha escolhida + mão de obra + taxa.
export function estimarServico(servico: Servico, linha: LinhaPeca, valorHora: number, origem: "app" | "qr"): number {
  const itens: ItemOrcamento[] = [];
  for (const sp of pecasDoServico(servico.id)) {
    const peca = escolherPeca(sp.familia, linha);
    if (peca) itens.push(itemDePeca(0, peca, sp.quantidade, "defeito", "", ""));
  }
  itens.push(itemMaoDeObra(0, servico.nome, "defeito", servico.tempo_padrao_h, servico.descricao_padrao, ""));
  return calcularOrcamento(itens, valorHora, origem).total;
}

function itemDePeca(osId: number, peca: Peca, quantidade: number, grupo: ItemOrcamento["grupo"], explicacaoPadrao: string, explicacaoMecanico: string): ItemOrcamento {
  return {
    id: 0,
    os_id: osId,
    tipo: "peca",
    descricao: `${peca.familia} · ${peca.marca}`,
    grupo,
    quantidade,
    valor_unit: peca.preco,
    horas: 0,
    explicacao_padrao: explicacaoPadrao,
    explicacao_mecanico: explicacaoMecanico,
    peca_id: peca.id,
    familia: peca.familia,
    linha: peca.linha,
    garantia_meses: peca.garantia_meses,
    seguranca: peca.seguranca,
    encomendada: 0,
    retificacao: 0,
    justificativa: "",
    prova: "",
  };
}

function itemMaoDeObra(osId: number, descricao: string, grupo: ItemOrcamento["grupo"], horas: number, explicacaoPadrao: string, explicacaoMecanico: string): ItemOrcamento {
  return {
    id: 0,
    os_id: osId,
    tipo: "mao_de_obra",
    descricao,
    grupo,
    quantidade: 1,
    valor_unit: 0,
    horas,
    explicacao_padrao: explicacaoPadrao,
    explicacao_mecanico: explicacaoMecanico,
    peca_id: null,
    familia: "",
    linha: null,
    garantia_meses: 0,
    seguranca: 0,
    encomendada: 0,
    retificacao: 0,
    justificativa: "",
    prova: "",
  };
}

export function itemValorFechado(osId: number, descricao: string, valor: number, explicacao: string): ItemOrcamento {
  return {
    ...itemMaoDeObra(osId, descricao, "defeito", 0, explicacao, ""),
    tipo: "valor_fechado",
    valor_unit: valor,
  };
}

// ---------- Ordens de serviço ----------
export interface OSCompleta extends OrdemServico {
  cliente: Cliente;
  veiculo: Veiculo;
  prestador: Prestador;
  servico: Servico | undefined;
  itens: ItemOrcamento[];
  avaliacao: Avaliacao | undefined;
  vistorias: Vistoria[];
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
    vistorias: listarVistoriasDaOS(os.id),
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
  tipo: TipoOS;
  descricao: string;
  data_agendada: string;
  origem: "app" | "qr";
  linha_peca: LinhaPeca;
  status?: StatusOS;
  itens?: ItemOrcamento[];
}): number {
  const t = agora();
  const r = db()
    .prepare(
      `INSERT INTO ordens (cliente_id, veiculo_id, prestador_id, servico_id, tipo, status, descricao, data_agendada, origem, linha_peca, criado_em, atualizado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(d.cliente_id, d.veiculo_id, d.prestador_id, d.servico_id, d.tipo, d.status ?? "solicitada", d.descricao, d.data_agendada, d.origem, d.linha_peca, t, t);
  const id = Number(r.lastInsertRowid);
  // Serviço de catálogo: peças da linha escolhida + mão de obra com tempo padrão já entram no orçamento.
  if (d.servico_id) {
    const s = obterServico(d.servico_id);
    if (s) {
      for (const sp of pecasDoServico(s.id)) {
        const peca = escolherPeca(sp.familia, d.linha_peca);
        if (peca) adicionarItem(itemDePeca(id, peca, sp.quantidade, "defeito", "", ""));
      }
      adicionarItem(itemMaoDeObra(id, s.nome, "defeito", s.tempo_padrao_h, s.descricao_padrao, ""));
    }
  }
  for (const i of d.itens ?? []) adicionarItem({ ...i, os_id: id });
  return id;
}

export function atualizarStatusOS(
  id: number,
  status: StatusOS,
  extras: { motivo_recusa?: string | null; observacao_prestador?: string; confirmado?: boolean; pagamento?: OrdemServico["pagamento"] } = {}
) {
  const t = agora();
  db()
    .prepare(
      `UPDATE ordens SET status = ?, atualizado_em = ?,
         motivo_recusa = COALESCE(?, motivo_recusa),
         observacao_prestador = COALESCE(?, observacao_prestador),
         pagamento = COALESCE(?, pagamento),
         confirmado_em = CASE WHEN ? = 1 THEN ? ELSE confirmado_em END
       WHERE id = ?`
    )
    .run(status, t, extras.motivo_recusa ?? null, extras.observacao_prestador ?? null, extras.pagamento ?? null, extras.confirmado ? 1 : 0, t, id);
}

// Seção 30, passos 5 e 6: só na entrada do veículo o pagamento é retido e as peças são encomendadas.
export function registrarEntradaVeiculo(osId: number, prazoDias: number) {
  const t = agora();
  const prazo = somarDias(t, Math.max(1, prazoDias));
  db()
    .prepare("UPDATE ordens SET status = 'em_andamento', pagamento = 'retido', entrada_em = ?, prazo_entrega = ?, atualizado_em = ? WHERE id = ?")
    .run(t, prazo, t, osId);
  db().prepare("UPDATE itens_orcamento SET encomendada = 1 WHERE os_id = ? AND tipo = 'peca' AND retificacao = 0").run(osId);
}

export function listarItens(osId: number): ItemOrcamento[] {
  return db().prepare("SELECT * FROM itens_orcamento WHERE os_id = ? ORDER BY retificacao, grupo, id").all(osId) as unknown as ItemOrcamento[];
}

export function adicionarItem(i: Omit<ItemOrcamento, "id">): number {
  const r = db()
    .prepare(
      `INSERT INTO itens_orcamento (os_id, tipo, descricao, grupo, quantidade, valor_unit, horas, explicacao_padrao, explicacao_mecanico, peca_id, familia, linha, garantia_meses, seguranca, encomendada, retificacao, justificativa, prova)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      i.os_id, i.tipo, i.descricao, i.grupo, i.quantidade, i.valor_unit, i.horas, i.explicacao_padrao, i.explicacao_mecanico,
      i.peca_id, i.familia, i.linha, i.garantia_meses, i.seguranca, i.encomendada, i.retificacao, i.justificativa, i.prova
    );
  return Number(r.lastInsertRowid);
}

export function adicionarItemDePeca(osId: number, peca: Peca, quantidade: number, grupo: ItemOrcamento["grupo"], explicacaoPadrao: string, explicacaoMecanico: string, retificacao?: { tipo: string; justificativa: string; prova: string }): number {
  const item = itemDePeca(osId, peca, quantidade, grupo, explicacaoPadrao, explicacaoMecanico);
  if (retificacao) {
    item.retificacao = 1;
    item.justificativa = retificacao.justificativa;
    item.prova = retificacao.prova;
  }
  return adicionarItem(item);
}

export function adicionarItemMaoDeObra(osId: number, descricao: string, grupo: ItemOrcamento["grupo"], horas: number, explicacaoMecanico: string, retificacao?: { justificativa: string; prova: string }): number {
  const item = itemMaoDeObra(osId, descricao, grupo, horas, "", explicacaoMecanico);
  if (retificacao) {
    item.retificacao = 1;
    item.justificativa = retificacao.justificativa;
    item.prova = retificacao.prova;
  }
  return adicionarItem(item);
}

export function removerItem(itemId: number, osId: number) {
  db().prepare("DELETE FROM itens_orcamento WHERE id = ? AND os_id = ?").run(itemId, osId);
}

// Seção 29: trocar a linha da peça dentro da OS; o total se atualiza.
export function trocarLinhaItem(itemId: number, osId: number, linha: LinhaPeca): boolean {
  const item = db().prepare("SELECT * FROM itens_orcamento WHERE id = ? AND os_id = ?").get(itemId, osId) as unknown as ItemOrcamento | undefined;
  if (!item || item.tipo !== "peca" || !item.familia) return false;
  const nova = db()
    .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 LIMIT 1")
    .get(item.familia, linha) as unknown as Peca | undefined;
  if (!nova) return false;
  db()
    .prepare("UPDATE itens_orcamento SET peca_id = ?, linha = ?, valor_unit = ?, garantia_meses = ?, descricao = ? WHERE id = ?")
    .run(nova.id, nova.linha, nova.preco, nova.garantia_meses, `${nova.familia} · ${nova.marca}`, itemId);
  return true;
}

export function trocarLinhaOS(osId: number, linha: LinhaPeca) {
  db().prepare("UPDATE ordens SET linha_peca = ?, atualizado_em = ? WHERE id = ?").run(linha, agora(), osId);
  for (const i of listarItens(osId)) if (i.tipo === "peca" && i.familia) trocarLinhaItem(i.id, osId, linha);
}

// Seção 30: retificação. Cliente aprova a diferença (itens viram definitivos) ou recusa (leva o carro, valor volta).
export function aprovarRetificacao(osId: number) {
  const t = agora();
  db().prepare("UPDATE itens_orcamento SET retificacao = 0, encomendada = CASE WHEN tipo = 'peca' THEN 1 ELSE encomendada END WHERE os_id = ? AND retificacao = 1").run(osId);
  db().prepare("UPDATE ordens SET status = 'em_andamento', atualizado_em = ? WHERE id = ?").run(t, osId);
}

export function recusarRetificacao(osId: number) {
  const t = agora();
  db().prepare("DELETE FROM itens_orcamento WHERE os_id = ? AND retificacao = 1").run(osId);
  db()
    .prepare("UPDATE ordens SET status = 'cancelada', pagamento = 'estornado', observacao_prestador = ?, atualizado_em = ? WHERE id = ?")
    .run("Cliente recusou a retificação: leva o carro sem pagar e o valor retido volta inteiro.", t, osId);
}

export function itemDiagnostico(osId: number, justificativa: string, prova: string): Omit<ItemOrcamento, "id"> {
  const item = itemMaoDeObra(osId, `Diagnóstico (tempo padrão ${CONFIG_ORCAMENTO.horasDiagnostico} h)`, "defeito", CONFIG_ORCAMENTO.horasDiagnostico, "Diagnóstico de verdade: o defeito é outro e exige investigação.", "");
  item.retificacao = 1;
  item.justificativa = justificativa;
  item.prova = prova;
  return item;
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
  // Regra simples: usa o km atual e a última OS concluída daquele serviço. É referência, não decisão técnica.
  const servicos = listarServicos().filter((s) => s.intervalo_km);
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

// ---------- Leilão reverso (seção 26, médio reparo) ----------
export interface ChamadaCompleta extends Chamada {
  cliente: Cliente;
  veiculo: Veiculo;
  propostas: (Proposta & { prestador: Prestador; stats: EstatisticasPrestador; distancia: number })[];
}

function completarChamada(c: Chamada): ChamadaCompleta {
  const cliente = obterCliente(c.cliente_id)!;
  const propostas = (db().prepare("SELECT * FROM propostas WHERE chamada_id = ? ORDER BY valor_max").all(c.id) as unknown as Proposta[]).map((p) => {
    const prestador = obterPrestador(p.prestador_id)!;
    return {
      ...p,
      prestador,
      stats: estatisticasPrestador(p.prestador_id),
      distancia: Math.round(distanciaKm(cliente.lat, cliente.lng, prestador.lat, prestador.lng) * 10) / 10,
    };
  });
  return { ...c, cliente, veiculo: obterVeiculo(c.veiculo_id)!, propostas };
}

export function criarChamada(d: { cliente_id: number; veiculo_id: number; descricao: string; fotos_externas: boolean; fotos_internas: boolean; video: boolean }): number {
  const r = db()
    .prepare("INSERT INTO chamadas (cliente_id, veiculo_id, descricao, fotos_externas, fotos_internas, video, status, criado_em) VALUES (?,?,?,?,?,?,'aberta',?)")
    .run(d.cliente_id, d.veiculo_id, d.descricao, d.fotos_externas ? 1 : 0, d.fotos_internas ? 1 : 0, d.video ? 1 : 0, agora());
  return Number(r.lastInsertRowid);
}

export function obterChamada(id: number): ChamadaCompleta | undefined {
  const c = db().prepare("SELECT * FROM chamadas WHERE id = ?").get(id) as unknown as Chamada | undefined;
  return c ? completarChamada(c) : undefined;
}

export function listarChamadasDoCliente(clienteId: number): ChamadaCompleta[] {
  return (db().prepare("SELECT * FROM chamadas WHERE cliente_id = ? ORDER BY id DESC").all(clienteId) as unknown as Chamada[]).map(completarChamada);
}

export function listarChamadasAbertas(): ChamadaCompleta[] {
  return (db().prepare("SELECT * FROM chamadas WHERE status = 'aberta' ORDER BY id DESC").all() as unknown as Chamada[]).map(completarChamada);
}

export function criarProposta(d: { chamada_id: number; prestador_id: number; valor_min: number; valor_max: number; prazo_dias: number; observacao: string }) {
  db().prepare("DELETE FROM propostas WHERE chamada_id = ? AND prestador_id = ?").run(d.chamada_id, d.prestador_id);
  db()
    .prepare("INSERT INTO propostas (chamada_id, prestador_id, valor_min, valor_max, prazo_dias, observacao, criado_em) VALUES (?,?,?,?,?,?,?)")
    .run(d.chamada_id, d.prestador_id, d.valor_min, d.valor_max, d.prazo_dias, d.observacao, agora());
}

// Cliente aceita uma proposta: vira OS do tipo leilão com o teto como valor fechado; aumento só com justificativa (retificação).
export function aceitarProposta(chamadaId: number, propostaId: number, dataAgendada: string): number | undefined {
  const chamada = obterChamada(chamadaId);
  const proposta = chamada?.propostas.find((p) => p.id === propostaId);
  if (!chamada || !proposta || chamada.status !== "aberta") return undefined;
  const osId = criarOS({
    cliente_id: chamada.cliente_id,
    veiculo_id: chamada.veiculo_id,
    prestador_id: proposta.prestador_id,
    servico_id: null,
    tipo: "leilao",
    descricao: `Médio reparo (leilão reverso): ${chamada.descricao}`,
    data_agendada: dataAgendada,
    origem: "app",
    linha_peca: LINHA_PADRAO,
    status: "orcamento_aprovado",
    itens: [
      itemValorFechado(0, `Reparo conforme proposta (teto ${proposta.valor_max.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}, faixa a partir de ${proposta.valor_min.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})`, proposta.valor_max, `Prazo informado pela oficina: ${proposta.prazo_dias} dia(s). ${proposta.observacao}`),
    ],
  });
  db().prepare("UPDATE ordens SET confirmado_em = ? WHERE id = ?").run(agora(), osId);
  db().prepare("UPDATE chamadas SET status = 'fechada', os_id = ? WHERE id = ?").run(osId, chamadaId);
  return osId;
}

// ---------- Aba Outros (seção 31) ----------
export interface CategoriaPersonalizadaCompleta extends CategoriaPersonalizada {
  prestador: Prestador;
  servicos: ServicoPersonalizado[];
}

function completarCategoria(c: CategoriaPersonalizada): CategoriaPersonalizadaCompleta {
  return {
    ...c,
    prestador: obterPrestador(c.prestador_id)!,
    servicos: db().prepare("SELECT * FROM servicos_personalizados WHERE categoria_id = ? ORDER BY id").all(c.id) as unknown as ServicoPersonalizado[],
  };
}

export function criarCategoriaPersonalizada(d: { prestador_id: number; nome: string; descricao: string; regulada: boolean; licenca_informada: boolean; atende_domicilio: boolean }): number {
  const t = agora();
  // Evita duplicata simples: mesmo nome (sem acento/caixa) de outro prestador aprovado vira "mais dados".
  const existente = db()
    .prepare("SELECT id FROM categorias_personalizadas WHERE lower(nome) = lower(?) AND status = 'aprovado' LIMIT 1")
    .get(d.nome) as { id: number } | undefined;
  const status: StatusCategoriaPersonalizada = existente ? "mais_dados" : "em_analise";
  const resposta = existente ? "Já existe uma categoria aprovada com esse nome. Confirme se é a mesma ou descreva a diferença." : "";
  const r = db()
    .prepare(
      `INSERT INTO categorias_personalizadas (prestador_id, nome, descricao, regulada, licenca_informada, atende_domicilio, status, resposta_admin, criado_em, atualizado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    )
    .run(d.prestador_id, d.nome, d.descricao, d.regulada ? 1 : 0, d.licenca_informada ? 1 : 0, d.atende_domicilio ? 1 : 0, status, resposta, t, t);
  return Number(r.lastInsertRowid);
}

export function adicionarServicoPersonalizado(d: Omit<ServicoPersonalizado, "id">) {
  db()
    .prepare("INSERT INTO servicos_personalizados (categoria_id, nome, tipo_preco, preco, incluido, tempo_medio_h, area_atendimento, garantia) VALUES (?,?,?,?,?,?,?,?)")
    .run(d.categoria_id, d.nome, d.tipo_preco, d.preco, d.incluido, d.tempo_medio_h, d.area_atendimento, d.garantia);
}

export function obterCategoriaPersonalizada(id: number): CategoriaPersonalizadaCompleta | undefined {
  const c = db().prepare("SELECT * FROM categorias_personalizadas WHERE id = ?").get(id) as unknown as CategoriaPersonalizada | undefined;
  return c ? completarCategoria(c) : undefined;
}

export function obterServicoPersonalizado(id: number): ServicoPersonalizado | undefined {
  return db().prepare("SELECT * FROM servicos_personalizados WHERE id = ?").get(id) as unknown as ServicoPersonalizado | undefined;
}

export function listarCategoriasDoPrestador(prestadorId: number): CategoriaPersonalizadaCompleta[] {
  return (db().prepare("SELECT * FROM categorias_personalizadas WHERE prestador_id = ? ORDER BY id DESC").all(prestadorId) as unknown as CategoriaPersonalizada[]).map(completarCategoria);
}

export function listarCategoriasParaRevisao(): CategoriaPersonalizadaCompleta[] {
  return (db().prepare("SELECT * FROM categorias_personalizadas ORDER BY CASE status WHEN 'em_analise' THEN 0 WHEN 'mais_dados' THEN 1 ELSE 2 END, id DESC").all() as unknown as CategoriaPersonalizada[]).map(completarCategoria);
}

export function listarCategoriasAprovadas(): CategoriaPersonalizadaCompleta[] {
  return (db().prepare("SELECT * FROM categorias_personalizadas WHERE status = 'aprovado' ORDER BY nome").all() as unknown as CategoriaPersonalizada[]).map(completarCategoria);
}

export function revisarCategoria(id: number, status: StatusCategoriaPersonalizada, resposta: string) {
  db().prepare("UPDATE categorias_personalizadas SET status = ?, resposta_admin = ?, atualizado_em = ? WHERE id = ?").run(status, resposta, agora(), id);
}

export function atualizarCategoriaPersonalizada(id: number, d: { descricao: string; licenca_informada: boolean }) {
  db()
    .prepare("UPDATE categorias_personalizadas SET descricao = ?, licenca_informada = ?, status = 'em_analise', atualizado_em = ? WHERE id = ?")
    .run(d.descricao, d.licenca_informada ? 1 : 0, agora(), id);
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
    retidos: n("SELECT COUNT(*) AS n FROM ordens WHERE pagamento = 'retido'"),
    avaliacoes: n("SELECT COUNT(*) AS n FROM avaliacoes"),
    chamadasAbertas: n("SELECT COUNT(*) AS n FROM chamadas WHERE status = 'aberta'"),
    categoriasEmAnalise: n("SELECT COUNT(*) AS n FROM categorias_personalizadas WHERE status <> 'aprovado'"),
  };
}
