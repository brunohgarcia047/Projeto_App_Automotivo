// Consultas e gravações no banco. As telas e ações usam só estas funções.
import { db, agora, numeroConfig } from "./db";
import { intervaloOleo } from "./referencia";
import { distanciaKm } from "./geo";
import { pontuacaoRanking, selosDoPrestador } from "./ranking";
import { CONFIG_ORCAMENTO, calcularOrcamento, somarDias } from "./orcamento";
import type {
  Anuncio,
  Avaliacao,
  Campanha,
  Categoria,
  CategoriaPersonalizada,
  Chamada,
  ClassificacaoAnuncio,
  Cliente,
  ContaPagar,
  Disputa,
  Funcionario,
  ItemEstoque,
  ItemOrcamento,
  Laudo,
  LinhaPeca,
  Mensagem,
  MovimentoEstoque,
  OrdemServico,
  Peca,
  PedidoCompra,
  Porte,
  Posto,
  Prestador,
  Proposta,
  RegistroKm,
  Servico,
  ServicoPeca,
  ServicoPersonalizado,
  StatusCategoriaPersonalizada,
  StatusOS,
  TipoCampanha,
  TipoEmergencia,
  TipoLaudo,
  TipoOS,
  TipoVistoria,
  Veiculo,
  Vistoria,
} from "./tipos";
import { CATEGORIAS_RELACIONADAS, DEFEITOS_REPASSE, EMERGENCIAS, LINHA_PADRAO } from "./tipos";

// ---------- Clientes ----------
export function listarClientes(): Cliente[] {
  return db().prepare("SELECT * FROM clientes ORDER BY nome").all() as unknown as Cliente[];
}

export function obterCliente(id: number): Cliente | undefined {
  return db().prepare("SELECT * FROM clientes WHERE id = ?").get(id) as unknown as Cliente | undefined;
}

export function criarCliente(d: { nome: string; telefone: string; email: string; documento: string; cidade: string; codigo_indicacao?: string }): number {
  // Protótipo: cidade define coordenadas aproximadas para simular proximidade.
  const coords = coordenadasCidade(d.cidade);
  const indicador = d.codigo_indicacao
    ? (db().prepare("SELECT id FROM clientes WHERE codigo_indicacao = ?").get(d.codigo_indicacao.toUpperCase()) as { id: number } | undefined)
    : undefined;
  const codigo = d.nome.split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) + String(Date.now()).slice(-4);
  const r = db()
    .prepare(
      "INSERT INTO clientes (nome, telefone, email, documento, cidade, lat, lng, lat_trabalho, lng_trabalho, premium, codigo_indicacao, indicado_por, criado_em) VALUES (?,?,?,?,?,?,?,?,?,0,?,?,?)"
    )
    .run(d.nome, d.telefone, d.email, d.documento, d.cidade, coords.lat, coords.lng, coords.lat, coords.lng, codigo, indicador?.id ?? null, agora());
  return Number(r.lastInsertRowid);
}

export function alternarPremium(clienteId: number) {
  db().prepare("UPDATE clientes SET premium = CASE WHEN premium = 1 THEN 0 ELSE 1 END WHERE id = ?").run(clienteId);
}

export function coordenadasCidade(cidade: string): { lat: number; lng: number } {
  const c = cidade.toLowerCase();
  const CIDADES: [string, number, number][] = [
    ["blumenau", -26.9194, -49.0661], ["itajai", -26.9078, -48.6619], ["joinville", -26.3045, -48.8487], ["balneario camboriu", -26.9906, -48.6348],
    ["brusque", -27.0977, -48.9177], ["camboriu", -27.0242, -48.6544], ["navegantes", -26.8989, -48.6544], ["penha", -26.7692, -48.6457],
    ["tijucas", -27.2411, -48.6339], ["gaspar", -26.9333, -48.9586], ["jaragua do sul", -26.4851, -49.0664], ["criciuma", -28.6775, -49.3697],
    ["tubarao", -28.4667, -49.0069], ["lages", -27.8161, -50.3261], ["chapeco", -27.1004, -52.6152], ["curitiba", -25.4284, -49.2733],
    ["porto alegre", -30.0346, -51.2177], ["sao paulo", -23.5505, -46.6333], ["rio de janeiro", -22.9068, -43.1729], ["belo horizonte", -19.9167, -43.9345],
  ];
  const cn = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const achada = CIDADES.find(([n]) => cn.includes(n));
  if (achada) return { lat: achada[1], lng: achada[2] };
  if (c.includes("são josé") || c.includes("sao jose")) return { lat: -27.6136, lng: -48.6366 };
  if (c.includes("palhoça") || c.includes("palhoca")) return { lat: -27.6386, lng: -48.6703 };
  if (c.includes("biguaçu") || c.includes("biguacu")) return { lat: -27.4939, lng: -48.6556 };
  return { lat: -27.5954, lng: -48.548 }; // Florianópolis (padrão)
}

// Menor distância entre casa/trabalho do cliente e o prestador (seção 4: próximas de casa e trabalho).
export function distanciaCliente(c: Cliente, lat: number, lng: number): number {
  const casa = distanciaKm(c.lat, c.lng, lat, lng);
  const trabalho = c.lat_trabalho ? distanciaKm(c.lat_trabalho, c.lng_trabalho, lat, lng) : casa;
  return Math.round(Math.min(casa, trabalho) * 10) / 10;
}

// Economia do cliente (seção 2/3: ícone mostra quanto já economizou).
export function economiaDoCliente(clienteId: number): { total: number; servicos: number } {
  const r = db()
    .prepare("SELECT COALESCE(SUM(desconto),0) AS total, COUNT(*) AS servicos FROM ordens WHERE cliente_id = ? AND status = 'concluida'")
    .get(clienteId) as { total: number; servicos: number };
  return r;
}

// ---------- Favoritos (seção 2) ----------
export function listarFavoritos(clienteId: number): Prestador[] {
  return db()
    .prepare("SELECT p.* FROM favoritos f JOIN prestadores p ON p.id = f.prestador_id WHERE f.cliente_id = ? ORDER BY f.criado_em DESC")
    .all(clienteId) as unknown as Prestador[];
}

export function ehFavorito(clienteId: number, prestadorId: number): boolean {
  return !!db().prepare("SELECT 1 FROM favoritos WHERE cliente_id = ? AND prestador_id = ?").get(clienteId, prestadorId);
}

export function alternarFavorito(clienteId: number, prestadorId: number): boolean {
  if (ehFavorito(clienteId, prestadorId)) {
    db().prepare("DELETE FROM favoritos WHERE cliente_id = ? AND prestador_id = ?").run(clienteId, prestadorId);
    return false;
  }
  db().prepare("INSERT INTO favoritos (cliente_id, prestador_id, criado_em) VALUES (?,?,?)").run(clienteId, prestadorId, agora());
  return true;
}

// ---------- Veículos ----------
export function listarVeiculosDoCliente(clienteId: number): Veiculo[] {
  return db().prepare("SELECT * FROM veiculos WHERE cliente_id = ? AND encerrado = 0 ORDER BY id").all(clienteId) as unknown as Veiculo[];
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
  registrarKm(id, d.km_atual, "cliente_digitado");
  return id;
}

const normPlacaVeic = (p: string) => p.toUpperCase().replace(/[^A-Z0-9]/g, "");
export function placaEmUso(placa: string): boolean {
  const alvo = normPlacaVeic(placa);
  return (db().prepare("SELECT placa FROM veiculos WHERE encerrado = 0").all() as { placa: string }[]).some((v) => normPlacaVeic(v.placa) === alvo);
}

export function anuncioAtivoDoVeiculo(veiculoId: number): boolean {
  return !!db().prepare("SELECT id FROM anuncios WHERE veiculo_id = ? AND status = 'ativo'").get(veiculoId);
}

export function conferirDocumento(veiculoId: number) {
  db().prepare("UPDATE veiculos SET documento_conferido = 1 WHERE id = ?").run(veiculoId);
}

export function registrarKm(veiculoId: number, km: number, origem: RegistroKm["origem"]) {
  const t = agora();
  db().prepare("INSERT INTO registros_km (veiculo_id, km, origem, data) VALUES (?,?,?,?)").run(veiculoId, km, origem, t);
  db().prepare("UPDATE veiculos SET km_atual = MAX(km_atual, ?) WHERE id = ?").run(km, veiculoId);
  // Veículo alugado de frotista: o km também alimenta a frota (módulo de frotas).
  const vf = db().prepare("SELECT veiculo_frota_id AS f FROM veiculos WHERE id = ?").get(veiculoId) as { f: number | null } | undefined;
  if (vf?.f) {
    db().prepare("INSERT INTO km_frota (veiculo_id, km, origem, data) VALUES (?,?,?,?)").run(vf.f, km, origem === "cliente_foto" ? "foto" : origem === "cliente_digitado" ? "digitado" : "vistoria", t);
    db().prepare("UPDATE veiculos_frota SET km_atual = MAX(km_atual, ?) WHERE id = ?").run(km, vf.f);
  }
}

export function listarKm(veiculoId: number): RegistroKm[] {
  return db().prepare("SELECT * FROM registros_km WHERE veiculo_id = ? ORDER BY data DESC").all(veiculoId) as unknown as RegistroKm[];
}

// Estimativa automática por média (seção 2): km médio por semana a partir dos registros.
export function estimativaKmSemanal(veiculoId: number): number | null {
  const regs = listarKm(veiculoId).filter((r) => r.origem !== "estimativa");
  if (regs.length < 2) return null;
  const mais = regs[0];
  const menos = regs[regs.length - 1];
  const semanas = (new Date(mais.data).getTime() - new Date(menos.data).getTime()) / (7 * 24 * 3600000);
  if (semanas <= 0) return null;
  return Math.round((mais.km - menos.km) / semanas);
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
      .prepare(`SELECT * FROM prestadores WHERE frotista_id IS NULL AND categoria IN (${marcadores}) ORDER BY nome`)
      .all(...categorias) as unknown as Prestador[];
  }
  return db().prepare("SELECT * FROM prestadores WHERE frotista_id IS NULL ORDER BY nome").all() as unknown as Prestador[];
}

export function obterPrestador(id: number): Prestador | undefined {
  return db().prepare("SELECT * FROM prestadores WHERE id = ?").get(id) as unknown as Prestador | undefined;
}

export function alternarAgenda(prestadorId: number) {
  db().prepare("UPDATE prestadores SET agenda_aberta = CASE WHEN agenda_aberta = 1 THEN 0 ELSE 1 END WHERE id = ?").run(prestadorId);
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
  medias: { atendimento: number; preco: number; prazo: number; qualidade: number };
  eficiencia: number | null; // tempo padrão / tempo cronometrado (>1 = terminou antes)
  retificacoes: number;
  selos: string[];
}

export function estatisticasPrestador(prestadorId: number): EstatisticasPrestador {
  const a = db()
    .prepare(
      `SELECT AVG(nota) AS media, COUNT(*) AS n, AVG(nota_atendimento) AS at, AVG(nota_preco) AS pr, AVG(nota_prazo) AS pz, AVG(nota_qualidade) AS q
       FROM avaliacoes WHERE prestador_id = ?`
    )
    .get(prestadorId) as { media: number | null; n: number; at: number | null; pr: number | null; pz: number | null; q: number | null };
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
  const ef = db()
    .prepare(
      `SELECT SUM(s.tempo_padrao_h) AS padrao,
              SUM((julianday(o.cronometro_fim) - julianday(o.cronometro_inicio)) * 24) AS real
       FROM ordens o JOIN servicos s ON s.id = o.servico_id
       WHERE o.prestador_id = ? AND o.cronometro_inicio IS NOT NULL AND o.cronometro_fim IS NOT NULL`
    )
    .get(prestadorId) as { padrao: number | null; real: number | null };
  const ret = db()
    .prepare("SELECT COUNT(DISTINCT os_id) AS n FROM itens_orcamento i JOIN ordens o ON o.id = i.os_id WHERE o.prestador_id = ? AND i.justificativa <> ''")
    .get(prestadorId) as { n: number };
  const decididos = (o.aceitos ?? 0) + (o.recusados ?? 0);
  const prestador = obterPrestador(prestadorId);
  const base = {
    mediaAvaliacao: a.n > 0 && a.media !== null ? Math.round(a.media * 10) / 10 : null,
    totalAvaliacoes: a.n,
    concluidos: o.concluidos ?? 0,
    atrasados: o.atrasados ?? 0,
    novo: prestador?.novo === 1,
  };
  return {
    ...base,
    totalPedidos: o.total,
    aceitos: o.aceitos ?? 0,
    recusados: o.recusados ?? 0,
    taxaAceitacao: decididos > 0 ? (o.aceitos ?? 0) / decididos : null,
    medias: {
      atendimento: Math.round((a.at ?? 0) * 10) / 10,
      preco: Math.round((a.pr ?? 0) * 10) / 10,
      prazo: Math.round((a.pz ?? 0) * 10) / 10,
      qualidade: Math.round((a.q ?? 0) * 10) / 10,
    },
    eficiencia: ef.padrao && ef.real ? Math.round((ef.padrao / ef.real) * 100) / 100 : null,
    retificacoes: ret.n,
    selos: selosDoPrestador(base),
  };
}

export interface PrestadorRanqueado extends Prestador {
  distancia: number;
  stats: EstatisticasPrestador;
  pontuacao: number;
  especialidadesLista: string[];
  estimativa: number | null;
  relacionado: boolean;
  topoPatrocinado: boolean;
  favorito: boolean;
  propria: boolean; // oficina própria do frotista do cliente: selo e primeiro lugar
}

export type OrdenacaoLista = "ranking" | "proximidade" | "avaliacao" | "preco";

export function listarPrestadoresRanqueados(
  cliente: Cliente,
  categoria: Categoria | undefined,
  ordenacao: OrdenacaoLista,
  opcoes: { servicoId?: number; linha?: LinhaPeca; apenasIds?: number[]; frotistasIds?: number[] } = {}
): PrestadorRanqueado[] {
  const categorias = categoria ? [categoria, ...(CATEGORIAS_RELACIONADAS[categoria] ?? [])] : undefined;
  let base = listarPrestadores(categorias).filter((p) => !["autopeca", "posto", "vistoria", "despachante"].includes(p.categoria));
  if (opcoes.apenasIds) base = base.filter((p) => opcoes.apenasIds!.includes(p.id));
  // Usuários de um frotista veem a oficina própria dele, com selo e em primeiro lugar.
  if (opcoes.frotistasIds?.length) {
    const m = opcoes.frotistasIds.map(() => "?").join(",");
    const proprias = (db().prepare(`SELECT * FROM prestadores WHERE frotista_id IN (${m}) AND categoria = 'oficina'`).all(...opcoes.frotistasIds) as unknown as Prestador[]).filter((p) => !categorias || categorias.includes(p.categoria));
    base = [...proprias, ...base];
  }
  const mediasPorCategoria = new Map<string, number>();
  for (const p of base) {
    const lista = base.filter((x) => x.categoria === p.categoria && x.valor_hora > 0);
    const media = lista.length ? lista.reduce((s, x) => s + x.valor_hora, 0) / lista.length : 0;
    mediasPorCategoria.set(p.categoria, media);
  }
  const servico = opcoes.servicoId ? obterServico(opcoes.servicoId) : undefined;
  // Patrocínio de topo só vale para quem busca aquele serviço (seção 4).
  const topos = new Set(
    (db()
      .prepare("SELECT prestador_id FROM campanhas WHERE tipo = 'topo_lista' AND status = 'aprovada' AND (servico_id IS NULL OR servico_id = ?)")
      .all(servico?.id ?? -1) as { prestador_id: number }[]).map((x) => x.prestador_id)
  );
  const favoritos = new Set(listarFavoritos(cliente.id).map((f) => f.id));
  const ranqueados: PrestadorRanqueado[] = base.map((p) => {
    const distancia = distanciaCliente(cliente, p.lat, p.lng);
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
      agendaAberta: p.agenda_aberta === 1,
    });
    const estimativa =
      servico && servico.categoria === p.categoria
        ? estimarServico(servico, opcoes.linha ?? LINHA_PADRAO, p.valor_hora, "app")
        : null;
    return {
      ...p,
      distancia,
      stats,
      pontuacao,
      especialidadesLista: especialidadesDe(p),
      estimativa,
      relacionado: categoria !== undefined && p.categoria !== categoria,
      topoPatrocinado: (p.patrocinado === 1 || topos.has(p.id)) && (stats.mediaAvaliacao === null || stats.mediaAvaliacao >= 4),
      favorito: favoritos.has(p.id),
      propria: p.frotista_id !== null,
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
  const proprias = ranqueados.filter((p) => p.propria).sort(comparar);
  const topo = ranqueados.filter((p) => !p.propria && p.topoPatrocinado).sort(comparar);
  const resto = ranqueados.filter((p) => !p.propria && !p.topoPatrocinado).sort(comparar);
  return [...proprias, ...topo, ...resto];
}

// ---------- Busca com "IA" (seção 4): texto livre -> serviços -> oficinas com orçamento ----------
export function buscarServicosPorTexto(texto: string): Servico[] {
  const termos = normalizar(texto).split(/\s+/).filter((t) => t.length > 2);
  if (termos.length === 0) return [];
  const todos = listarServicos();
  const pontuados = todos
    .map((s) => {
      const alvo = normalizar(`${s.nome} ${s.palavras} ${s.descricao_padrao}`);
      const pontos = termos.reduce((acc, t) => acc + (alvo.includes(t) ? 1 : 0), 0);
      return { s, pontos };
    })
    .filter((x) => x.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos);
  return pontuados.slice(0, 6).map((x) => x.s);
}

function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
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

export function escolherPeca(familia: string, linha: LinhaPeca): Peca | undefined {
  const exata = db()
    .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 ORDER BY preco LIMIT 1")
    .get(familia, linha) as unknown as Peca | undefined;
  if (exata) return exata;
  const ordem: LinhaPeca[] = ["primeira", "economica", "original", "usada"];
  for (const l of ordem) {
    const p = db()
      .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 ORDER BY preco LIMIT 1")
      .get(familia, l) as unknown as Peca | undefined;
    if (p) return p;
  }
  return undefined;
}

export function estimarServico(servico: Servico, linha: LinhaPeca, valorHora: number, origem: "app" | "qr"): number {
  const itens: ItemOrcamento[] = [];
  if (servico.preco_fixo > 0) {
    itens.push(itemValorFechado(0, servico.nome, servico.preco_fixo, servico.descricao_padrao));
  } else {
    for (const sp of pecasDoServico(servico.id)) {
      const peca = escolherPeca(sp.familia, linha);
      if (peca) itens.push(itemDePeca(0, peca, sp.quantidade, "defeito", "", ""));
    }
    itens.push(itemMaoDeObra(0, servico.nome, "defeito", servico.tempo_padrao_h, servico.descricao_padrao, ""));
  }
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
  funcionario: Funcionario | undefined;
  itens: ItemOrcamento[];
  avaliacao: Avaliacao | undefined;
  vistorias: Vistoria[];
  disputas: Disputa[];
}

function completarOS(os: OrdemServico): OSCompleta {
  return {
    ...os,
    cliente: obterCliente(os.cliente_id)!,
    veiculo: obterVeiculo(os.veiculo_id)!,
    prestador: obterPrestador(os.prestador_id)!,
    servico: os.servico_id ? obterServico(os.servico_id) : undefined,
    funcionario: os.funcionario_id ? obterFuncionario(os.funcionario_id) : undefined,
    itens: listarItens(os.id),
    avaliacao: db().prepare("SELECT * FROM avaliacoes WHERE os_id = ?").get(os.id) as unknown as Avaliacao | undefined,
    vistorias: listarVistoriasDaOS(os.id),
    disputas: db().prepare("SELECT * FROM disputas WHERE os_id = ? ORDER BY id DESC").all(os.id) as unknown as Disputa[],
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

export function buscarOSDoPrestador(prestadorId: number, texto: string): OSCompleta[] {
  const t = `%${texto.toUpperCase()}%`;
  const lista = db()
    .prepare(
      `SELECT o.* FROM ordens o JOIN veiculos v ON v.id = o.veiculo_id JOIN clientes c ON c.id = o.cliente_id
       WHERE o.prestador_id = ? AND (upper(v.placa) LIKE ? OR upper(c.nome) LIKE ?) ORDER BY o.id DESC`
    )
    .all(prestadorId, t, t) as unknown as OrdemServico[];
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
  desconto?: number;
  promocao_id?: number | null;
  os_original_id?: number | null;
}): number {
  const t = agora();
  // Cliente trazido pela oficina (favorita via QR) paga a taxa menor.
  const r = db()
    .prepare(
      `INSERT INTO ordens (cliente_id, veiculo_id, prestador_id, servico_id, tipo, status, descricao, data_agendada, origem, linha_peca, desconto, promocao_id, os_original_id, criado_em, atualizado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(d.cliente_id, d.veiculo_id, d.prestador_id, d.servico_id, d.tipo, d.status ?? "solicitada", d.descricao, d.data_agendada, d.origem, d.linha_peca, d.desconto ?? 0, d.promocao_id ?? null, d.os_original_id ?? null, t, t);
  const id = Number(r.lastInsertRowid);
  if (d.servico_id) {
    const s = obterServico(d.servico_id);
    if (s) {
      if (s.preco_fixo > 0) {
        adicionarItem(itemValorFechado(id, s.nome, s.preco_fixo, s.descricao_padrao));
      } else {
        for (const sp of pecasDoServico(s.id)) {
          const peca = escolherPeca(sp.familia, d.linha_peca);
          if (peca) adicionarItem(itemDePeca(id, peca, sp.quantidade, "defeito", "", ""));
        }
        adicionarItem(itemMaoDeObra(id, s.nome, "defeito", s.tempo_padrao_h, s.descricao_padrao, ""));
      }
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

// Seção 6.2 passos 5 e 6: só na entrada do veículo o pagamento é retido e as peças são pedidas ao lojista.
export function registrarEntradaVeiculo(osId: number, prazoDias: number) {
  const t = agora();
  const prazo = somarDias(t, Math.max(1, prazoDias));
  db()
    .prepare("UPDATE ordens SET status = 'em_andamento', pagamento = 'retido', entrada_em = ?, prazo_entrega = ?, atualizado_em = ? WHERE id = ?")
    .run(t, prazo, t, osId);
  encomendarPecasDaOS(osId);
}

function encomendarPecasDaOS(osId: number) {
  const os = db().prepare("SELECT prestador_id FROM ordens WHERE id = ?").get(osId) as { prestador_id: number };
  const itens = listarItens(osId).filter((i) => i.tipo === "peca" && i.retificacao === 0 && i.encomendada === 0 && i.peca_id);
  for (const i of itens) {
    // Se a oficina tem a peça no próprio estoque, usa dela (saída automática); senão pede à autopeça.
    const doEstoque = db()
      .prepare("SELECT * FROM estoque WHERE prestador_id = ? AND familia = ? AND linha = ? AND quantidade >= ? LIMIT 1")
      .get(os.prestador_id, i.familia, i.linha, i.quantidade) as unknown as ItemEstoque | undefined;
    if (doEstoque) {
      movimentarEstoque(doEstoque.id, "saida", i.quantidade, osId, `Uso na OS #${osId}`);
    } else {
      db()
        .prepare("INSERT INTO pedidos_compra (prestador_id, peca_id, quantidade, status, os_id, criado_em) VALUES (?,?,?,'pedido',?,?)")
        .run(os.prestador_id, i.peca_id, i.quantidade, osId, agora());
    }
  }
  db().prepare("UPDATE itens_orcamento SET encomendada = 1 WHERE os_id = ? AND tipo = 'peca' AND retificacao = 0").run(osId);
}

export function atribuirFuncionario(osId: number, funcionarioId: number | null) {
  db().prepare("UPDATE ordens SET funcionario_id = ?, atualizado_em = ? WHERE id = ?").run(funcionarioId, agora(), osId);
}

// Cronômetro do mecânico (seção 6.3): métrica interna.
export function iniciarCronometro(osId: number) {
  db().prepare("UPDATE ordens SET cronometro_inicio = COALESCE(cronometro_inicio, ?), atualizado_em = ? WHERE id = ?").run(agora(), agora(), osId);
}

export function pararCronometro(osId: number) {
  db().prepare("UPDATE ordens SET cronometro_fim = ?, atualizado_em = ? WHERE id = ?").run(agora(), agora(), osId);
}

// Seção 6.2 passo 7: prestador marca pronta; cliente aprova a vistoria de saída ou registra avaria.
export function marcarPronta(osId: number, observacao: string) {
  const t = agora();
  db()
    .prepare("UPDATE ordens SET status = 'pronta', observacao_prestador = ?, cronometro_fim = COALESCE(cronometro_fim, ?), atualizado_em = ? WHERE id = ?")
    .run(observacao, t, t, osId);
}

export function aceitarSaida(osId: number) {
  const t = agora();
  db()
    .prepare("UPDATE ordens SET status = 'concluida', saida_status = 'aprovada', pagamento = CASE WHEN pagamento = 'retido' THEN 'liberado' ELSE pagamento END, atualizado_em = ? WHERE id = ?")
    .run(t, osId);
}

export function registrarAvariaSaida(osId: number, descricao: string) {
  const t = agora();
  db().prepare("UPDATE ordens SET saida_status = 'avaria', atualizado_em = ? WHERE id = ?").run(t, osId);
  criarDisputa({ os_id: osId, tipo: "avaria_saida", aberta_por: "cliente", descricao });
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

export function trocarLinhaItem(itemId: number, osId: number, linha: LinhaPeca): boolean {
  const item = db().prepare("SELECT * FROM itens_orcamento WHERE id = ? AND os_id = ?").get(itemId, osId) as unknown as ItemOrcamento | undefined;
  if (!item || item.tipo !== "peca" || !item.familia) return false;
  const nova = db()
    .prepare("SELECT * FROM pecas WHERE familia = ? AND linha = ? AND estoque > 0 ORDER BY preco LIMIT 1")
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

export function aprovarRetificacao(osId: number) {
  const t = agora();
  db().prepare("UPDATE itens_orcamento SET retificacao = 0 WHERE os_id = ? AND retificacao = 1").run(osId);
  db().prepare("UPDATE ordens SET status = 'em_andamento', atualizado_em = ? WHERE id = ?").run(t, osId);
  encomendarPecasDaOS(osId);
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

// OS de garantia (seção 7.5): ligada à original, sem cobrança.
export function criarOSGarantia(original: OSCompleta, descricao: string, dataAgendada: string): number {
  return criarOS({
    cliente_id: original.cliente_id,
    veiculo_id: original.veiculo_id,
    prestador_id: original.prestador_id,
    servico_id: null,
    tipo: "garantia",
    descricao: `Garantia da OS #${original.id}: ${descricao}`,
    data_agendada: dataAgendada,
    origem: original.origem,
    linha_peca: original.linha_peca,
    status: "orcamento_aprovado",
    itens: [itemValorFechado(0, `Atendimento em garantia da OS #${original.id}`, 0, "Sem cobrança: coberto pela garantia da peça e da instalação.")],
    os_original_id: original.id,
  });
}

export function garantiasVigentes(clienteId?: number, prestadorId?: number): { os: OSCompleta; item: ItemOrcamento; vence: string; diasRestantes: number }[] {
  const base = clienteId ? listarOSDoCliente(clienteId) : prestadorId ? listarOSDoPrestador(prestadorId) : [];
  const hoje = Date.now();
  const lista: { os: OSCompleta; item: ItemOrcamento; vence: string; diasRestantes: number }[] = [];
  for (const os of base.filter((o) => o.status === "concluida")) {
    for (const item of os.itens.filter((i) => i.garantia_meses > 0)) {
      const d = new Date(os.atualizado_em);
      d.setMonth(d.getMonth() + item.garantia_meses);
      const dias = Math.ceil((d.getTime() - hoje) / 86400000);
      if (dias > 0) lista.push({ os, item, vence: d.toISOString().slice(0, 10), diasRestantes: dias });
    }
  }
  return lista.sort((a, b) => a.diasRestantes - b.diasRestantes);
}

// ---------- Emergência (seção 4 / 8.7) ----------
export function prestadoresEmergencia(tipo: TipoEmergencia, cliente: Cliente): (Prestador & { distancia: number; preco: number })[] {
  const cfg = EMERGENCIAS[tipo];
  const saida = numeroConfig("guincho_saida");
  const porKm = numeroConfig("guincho_por_km");
  const hora = new Date().getHours();
  const dia = new Date().getDay();
  let adicional = 1;
  if (hora >= 22 || hora < 6) adicional += numeroConfig("guincho_adicional_noite");
  if (dia === 0 || dia === 6) adicional += numeroConfig("guincho_adicional_fim_semana");
  adicional = Math.min(adicional, numeroConfig("guincho_teto_dinamico"));
  return listarPrestadores([cfg.categoria])
    .filter((p) => especialidadesDe(p).includes(cfg.especialidade) || cfg.categoria === "guincho")
    .map((p) => {
      const distancia = distanciaKm(cliente.lat, cliente.lng, p.lat, p.lng);
      const base = tipo === "guincho" ? saida + porKm * distancia * 2 : tipo === "pane_seca" || tipo === "pneu" || tipo === "chaveiro" ? saida * 0.8 : saida;
      return { ...p, distancia: Math.round(distancia * 10) / 10, preco: Math.round(base * adicional * 100) / 100 };
    })
    .sort((a, b) => a.distancia - b.distancia);
}

export function criarOSEmergencia(d: { cliente_id: number; veiculo_id: number; prestador_id: number; tipo: TipoEmergencia; preco: number; destino: string; descricao: string }): number {
  const cfg = EMERGENCIAS[d.tipo];
  return criarOS({
    cliente_id: d.cliente_id,
    veiculo_id: d.veiculo_id,
    prestador_id: d.prestador_id,
    servico_id: null,
    tipo: "emergencia",
    descricao: `${cfg.nome}: ${d.descricao}${d.destino ? ` · destino: ${d.destino}` : ""}`,
    data_agendada: new Date().toISOString().slice(0, 10),
    origem: "app",
    linha_peca: LINHA_PADRAO,
    status: "solicitada",
    itens: [itemValorFechado(0, `${cfg.nome} (tarifa tabelada${d.tipo === "guincho" ? ": saída + km" : ""})`, d.preco, "Pagamento retido até a entrega; vídeo na coleta e na entrega.")],
  });
}

// ---------- Promoções e patrocínio (seções 3 e 7.9) ----------
export interface CampanhaCompleta extends Campanha {
  prestador: Prestador;
  servico: Servico | undefined;
  liberadaParaGratis: boolean;
  restantes: number;
}

function completarCampanha(c: Campanha): CampanhaCompleta {
  const aprovadoEm = c.aprovado_em ? new Date(c.aprovado_em).getTime() : Date.now();
  const liberadaParaGratis = Date.now() - aprovadoEm >= c.horas_exclusivas_premium * 3600000;
  return {
    ...c,
    prestador: obterPrestador(c.prestador_id)!,
    servico: c.servico_id ? obterServico(c.servico_id) : undefined,
    liberadaParaGratis,
    restantes: c.lote > 0 ? Math.max(0, c.lote - c.vendidos) : 9999,
  };
}

export function listarCampanhasAtivas(cliente?: Cliente): CampanhaCompleta[] {
  const lista = (db().prepare("SELECT * FROM campanhas WHERE status = 'aprovada' ORDER BY id DESC").all() as unknown as Campanha[]).map(completarCampanha);
  // Promoção vai primeiro ao Premium; se não vender em algumas horas, aparece ao grátis (seção 3).
  return lista.filter((c) => c.restantes > 0 && (cliente?.premium === 1 || c.liberadaParaGratis || c.tipo !== "promocao"));
}

export function listarCampanhasDoPrestador(prestadorId: number): CampanhaCompleta[] {
  return (db().prepare("SELECT * FROM campanhas WHERE prestador_id = ? ORDER BY id DESC").all(prestadorId) as unknown as Campanha[]).map(completarCampanha);
}

export function listarCampanhasParaAprovar(): CampanhaCompleta[] {
  return (db().prepare("SELECT * FROM campanhas ORDER BY CASE status WHEN 'pendente' THEN 0 ELSE 1 END, id DESC").all() as unknown as Campanha[]).map(completarCampanha);
}

export function obterCampanha(id: number): CampanhaCompleta | undefined {
  const c = db().prepare("SELECT * FROM campanhas WHERE id = ?").get(id) as unknown as Campanha | undefined;
  return c ? completarCampanha(c) : undefined;
}

export function criarCampanha(d: { prestador_id: number; tipo: TipoCampanha; titulo: string; descricao: string; servico_id: number | null; preco_normal: number; preco_promocional: number; lote: number; orcamento_diario: number }): number {
  const horas = numeroConfig("horas_exclusivas_premium");
  const r = db()
    .prepare(
      `INSERT INTO campanhas (prestador_id, tipo, titulo, descricao, servico_id, preco_normal, preco_promocional, lote, vendidos, horas_exclusivas_premium, status, orcamento_diario, criado_em)
       VALUES (?,?,?,?,?,?,?,?,0,?,'pendente',?,?)`
    )
    .run(d.prestador_id, d.tipo, d.titulo, d.descricao, d.servico_id, d.preco_normal, d.preco_promocional, d.lote, horas, d.orcamento_diario, agora());
  return Number(r.lastInsertRowid);
}

export function decidirCampanha(id: number, status: "aprovada" | "recusada" | "encerrada") {
  db().prepare("UPDATE campanhas SET status = ?, aprovado_em = CASE WHEN ? = 'aprovada' THEN ? ELSE aprovado_em END WHERE id = ?").run(status, status, agora(), id);
}

export function comprarPromocao(campanhaId: number, clienteId: number, veiculoId: number, dataAgendada: string): number | undefined {
  const c = obterCampanha(campanhaId);
  const cliente = obterCliente(clienteId);
  if (!c || !cliente || c.status !== "aprovada" || c.restantes <= 0) return undefined;
  if (cliente.premium !== 1 && !c.liberadaParaGratis) return undefined;
  const desconto = Math.max(0, c.preco_normal - c.preco_promocional);
  const osId = criarOS({
    cliente_id: clienteId,
    veiculo_id: veiculoId,
    prestador_id: c.prestador_id,
    servico_id: null,
    tipo: "promocao",
    descricao: `Promoção: ${c.titulo}`,
    data_agendada: dataAgendada,
    origem: "app",
    linha_peca: LINHA_PADRAO,
    status: "orcamento_aprovado",
    itens: [itemValorFechado(0, `${c.servico?.nome ?? c.titulo} (promoção, de ${c.preco_normal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})`, c.preco_promocional, c.descricao)],
    desconto,
    promocao_id: c.id,
  });
  db().prepare("UPDATE ordens SET confirmado_em = ? WHERE id = ?").run(agora(), osId);
  db().prepare("UPDATE campanhas SET vendidos = vendidos + 1 WHERE id = ?").run(campanhaId);
  return osId;
}

// Sugestão de promoção em horário fraco (seção 7.4): dia da semana com menos OS.
export function diaMaisFraco(prestadorId: number): { dia: string; quantidade: number } {
  const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const contagem = [0, 0, 0, 0, 0, 0, 0];
  const linhas = db().prepare("SELECT data_agendada FROM ordens WHERE prestador_id = ? AND data_agendada <> ''").all(prestadorId) as { data_agendada: string }[];
  for (const l of linhas) {
    const d = new Date(l.data_agendada + "T12:00:00Z").getUTCDay();
    contagem[d]++;
  }
  let menor = 1; // ignora domingo
  for (let i = 1; i <= 5; i++) if (contagem[i] < contagem[menor]) menor = i;
  return { dia: dias[menor], quantidade: contagem[menor] };
}

// ---------- Avaliações (seção 7.8) ----------
export function criarAvaliacao(d: { os_id: number; prestador_id: number; cliente_id: number; notas: { atendimento: number; preco: number; prazo: number; qualidade: number }; comentario: string }) {
  const media = Math.round((d.notas.atendimento + d.notas.preco + d.notas.prazo + d.notas.qualidade) / 4);
  db()
    .prepare(
      "INSERT INTO avaliacoes (os_id, prestador_id, cliente_id, nota, nota_atendimento, nota_preco, nota_prazo, nota_qualidade, comentario, data) VALUES (?,?,?,?,?,?,?,?,?,?)"
    )
    .run(d.os_id, d.prestador_id, d.cliente_id, media, d.notas.atendimento, d.notas.preco, d.notas.prazo, d.notas.qualidade, d.comentario, agora());
}

export function responderAvaliacao(id: number, prestadorId: number, resposta: string, contestar: boolean) {
  db().prepare("UPDATE avaliacoes SET resposta_prestador = ?, contestada = ? WHERE id = ? AND prestador_id = ?").run(resposta, contestar ? 1 : 0, id, prestadorId);
  if (contestar) {
    const a = db().prepare("SELECT os_id FROM avaliacoes WHERE id = ?").get(id) as { os_id: number };
    criarDisputa({ os_id: a.os_id, tipo: "avaliacao", aberta_por: "prestador", descricao: `Contestação da avaliação: ${resposta}` });
  }
}

export function listarAvaliacoesDoPrestador(prestadorId: number): (Avaliacao & { cliente_nome: string })[] {
  return db()
    .prepare(
      `SELECT a.*, c.nome AS cliente_nome FROM avaliacoes a JOIN clientes c ON c.id = a.cliente_id
       WHERE a.prestador_id = ? ORDER BY a.data DESC`
    )
    .all(prestadorId) as unknown as (Avaliacao & { cliente_nome: string })[];
}

// ---------- Disputas (seção 10) ----------
export function criarDisputa(d: { os_id: number; tipo: Disputa["tipo"]; aberta_por: Disputa["aberta_por"]; descricao: string }): number {
  const r = db()
    .prepare("INSERT INTO disputas (os_id, tipo, aberta_por, descricao, status, criado_em) VALUES (?,?,?,?,'aberta',?)")
    .run(d.os_id, d.tipo, d.aberta_por, d.descricao, agora());
  return Number(r.lastInsertRowid);
}

export function listarDisputas(): (Disputa & { os: OSCompleta })[] {
  return (db().prepare("SELECT * FROM disputas ORDER BY CASE status WHEN 'aberta' THEN 0 ELSE 1 END, id DESC").all() as unknown as Disputa[]).map((d) => ({ ...d, os: obterOS(d.os_id)! }));
}

export function resolverDisputa(id: number, decisao: string, efeito: "liberar" | "estornar" | "nenhum") {
  const d = db().prepare("SELECT * FROM disputas WHERE id = ?").get(id) as unknown as Disputa;
  db().prepare("UPDATE disputas SET status = 'resolvida', decisao = ? WHERE id = ?").run(decisao, id);
  if (efeito === "liberar") aceitarSaida(d.os_id);
  if (efeito === "estornar") {
    db().prepare("UPDATE ordens SET status = 'cancelada', pagamento = 'estornado', atualizado_em = ? WHERE id = ?").run(agora(), d.os_id);
  }
}

// ---------- Alertas de manutenção ----------
export interface AlertaManutencao {
  servico: Servico;
  semaforo: "verde" | "amarelo" | "vermelho";
  motivo: string;
}

export function alertasDoVeiculo(veiculo: Veiculo): AlertaManutencao[] {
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
    // Troca de óleo: o intervalo vem da base do modelo (montadora) ou, sem ele, da prática de oficina; conta também o tempo.
    const ehOleo = /troca de [oó]leo/i.test(s.nome);
    const ref = ehOleo ? intervaloOleo(veiculo.ref_modelo_id) : null;
    const intervaloKm = ref ? ref.km : s.intervalo_km!;
    const nota = ref ? (ref.origem === "montadora" ? " · intervalo da montadora" : " · prática de oficina") : "";
    const rodado = veiculo.km_atual - kmUltima;
    const proporcao = rodado / intervaloKm;
    const meses = ref && ultima ? (Date.now() - new Date(ultima.atualizado_em).getTime()) / (30.44 * 86400e3) : 0;
    if (proporcao >= 1) {
      alertas.push({ servico: s, semaforo: "verde", motivo: `${rodado.toLocaleString("pt-BR")} km desde a última (intervalo ${intervaloKm.toLocaleString("pt-BR")} km)${nota}` });
    } else if (ref && ultima && meses >= ref.meses) {
      alertas.push({ servico: s, semaforo: "verde", motivo: `${Math.floor(meses)} meses desde a última (intervalo ${ref.meses} meses)${nota}` });
    } else if (proporcao >= 0.8) {
      alertas.push({ servico: s, semaforo: "amarelo", motivo: `Faltam ${(intervaloKm - rodado).toLocaleString("pt-BR")} km para o intervalo${nota}` });
    }
  }
  return alertas;
}

// ---------- Leilão reverso ----------
export interface ChamadaCompleta extends Chamada {
  cliente: Cliente;
  veiculo: Veiculo;
  propostas: (Proposta & { prestador: Prestador; stats: EstatisticasPrestador; distancia: number })[];
}

function completarChamada(c: Chamada): ChamadaCompleta {
  const cliente = obterCliente(c.cliente_id)!;
  const propostas = (db().prepare("SELECT * FROM propostas WHERE chamada_id = ? ORDER BY valor_max").all(c.id) as unknown as Proposta[]).map((p) => {
    const prestador = obterPrestador(p.prestador_id)!;
    return { ...p, prestador, stats: estatisticasPrestador(p.prestador_id), distancia: distanciaCliente(cliente, prestador.lat, prestador.lng) };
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

// ---------- Aba Outros ----------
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

// ---------- Funcionários (seção 7.3) ----------
export function listarFuncionarios(prestadorId: number): Funcionario[] {
  return db().prepare("SELECT * FROM funcionarios WHERE prestador_id = ? ORDER BY ativo DESC, id").all(prestadorId) as unknown as Funcionario[];
}

export function obterFuncionario(id: number): Funcionario | undefined {
  return db().prepare("SELECT * FROM funcionarios WHERE id = ?").get(id) as unknown as Funcionario | undefined;
}

export function criarFuncionario(d: { prestador_id: number; nome: string; cpf: string; celular: string; funcao: string; pode_aprovar_retificacao: boolean; pode_vistoriar: boolean; pode_financeiro: boolean }): number {
  const codigo = `CONV-${d.prestador_id}-${String(Date.now()).slice(-5)}`;
  const r = db()
    .prepare(
      "INSERT INTO funcionarios (prestador_id, nome, cpf, celular, funcao, ativo, pode_aprovar_retificacao, pode_vistoriar, pode_financeiro, codigo_convite, criado_em) VALUES (?,?,?,?,?,1,?,?,?,?,?)"
    )
    .run(d.prestador_id, d.nome, d.cpf, d.celular, d.funcao, d.pode_aprovar_retificacao ? 1 : 0, d.pode_vistoriar ? 1 : 0, d.pode_financeiro ? 1 : 0, codigo, agora());
  return Number(r.lastInsertRowid);
}

export function atualizarFuncionario(id: number, prestadorId: number, d: { ativo: boolean; pode_aprovar_retificacao: boolean; pode_vistoriar: boolean; pode_financeiro: boolean; funcao: string }) {
  db()
    .prepare("UPDATE funcionarios SET ativo = ?, pode_aprovar_retificacao = ?, pode_vistoriar = ?, pode_financeiro = ?, funcao = ? WHERE id = ? AND prestador_id = ?")
    .run(d.ativo ? 1 : 0, d.pode_aprovar_retificacao ? 1 : 0, d.pode_vistoriar ? 1 : 0, d.pode_financeiro ? 1 : 0, d.funcao, id, prestadorId);
}

export function produtividadeFuncionarios(prestadorId: number): { funcionario: Funcionario; os: number; horasCronometradas: number; horasPadrao: number }[] {
  return listarFuncionarios(prestadorId).map((f) => {
    const r = db()
      .prepare(
        `SELECT COUNT(*) AS os,
                COALESCE(SUM((julianday(o.cronometro_fim) - julianday(o.cronometro_inicio)) * 24), 0) AS horas,
                COALESCE(SUM(s.tempo_padrao_h), 0) AS padrao
         FROM ordens o LEFT JOIN servicos s ON s.id = o.servico_id
         WHERE o.funcionario_id = ? AND o.status IN ('concluida','pronta')`
      )
      .get(f.id) as { os: number; horas: number; padrao: number };
    return { funcionario: f, os: r.os, horasCronometradas: Math.round(r.horas * 10) / 10, horasPadrao: r.padrao };
  });
}

// ---------- Estoque (seção 7.2) ----------
export function listarEstoque(prestadorId: number, busca = ""): ItemEstoque[] {
  const t = `%${busca.toLowerCase()}%`;
  return db()
    .prepare("SELECT * FROM estoque WHERE prestador_id = ? AND (lower(nome) LIKE ? OR lower(codigo) LIKE ? OR lower(marca) LIKE ?) ORDER BY nome")
    .all(prestadorId, t, t, t) as unknown as ItemEstoque[];
}

export function obterItemEstoque(id: number): ItemEstoque | undefined {
  return db().prepare("SELECT * FROM estoque WHERE id = ?").get(id) as unknown as ItemEstoque | undefined;
}

export function criarItemEstoque(d: Omit<ItemEstoque, "id">): number {
  const r = db()
    .prepare("INSERT INTO estoque (prestador_id, nome, codigo, marca, linha, quantidade, unidade, custo, preco_venda, minimo, familia) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .run(d.prestador_id, d.nome, d.codigo, d.marca, d.linha, d.quantidade, d.unidade, d.custo, d.preco_venda, d.minimo, d.familia);
  const id = Number(r.lastInsertRowid);
  if (d.quantidade > 0) db().prepare("INSERT INTO movimentos_estoque (item_id, tipo, quantidade, motivo, data) VALUES (?,?,?,?,?)").run(id, "entrada", d.quantidade, "Cadastro inicial", agora());
  return id;
}

export function movimentarEstoque(itemId: number, tipo: MovimentoEstoque["tipo"], quantidade: number, osId: number | null, motivo: string) {
  db().prepare("INSERT INTO movimentos_estoque (item_id, tipo, quantidade, os_id, motivo, data) VALUES (?,?,?,?,?,?)").run(itemId, tipo, quantidade, osId, motivo, agora());
  if (tipo === "entrada") db().prepare("UPDATE estoque SET quantidade = quantidade + ? WHERE id = ?").run(quantidade, itemId);
  if (tipo === "saida") db().prepare("UPDATE estoque SET quantidade = MAX(0, quantidade - ?) WHERE id = ?").run(quantidade, itemId);
  if (tipo === "ajuste") db().prepare("UPDATE estoque SET quantidade = ? WHERE id = ?").run(quantidade, itemId);
}

export function listarMovimentos(prestadorId: number): (MovimentoEstoque & { item_nome: string })[] {
  return db()
    .prepare("SELECT m.*, e.nome AS item_nome FROM movimentos_estoque m JOIN estoque e ON e.id = m.item_id WHERE e.prestador_id = ? ORDER BY m.id DESC LIMIT 30")
    .all(prestadorId) as unknown as (MovimentoEstoque & { item_nome: string })[];
}

// Preço de venda da peça do estoque não pode passar o da autopeça (seção 6.1).
export function precoReferenciaAutopeca(familia: string, linha: LinhaPeca | null): number | null {
  if (!familia || !linha) return null;
  const p = db().prepare("SELECT preco FROM pecas WHERE familia = ? AND linha = ? LIMIT 1").get(familia, linha) as { preco: number } | undefined;
  return p?.preco ?? null;
}

// ---------- Compras (seção 7.6) ----------
export function listarPedidosCompra(prestadorId: number): (PedidoCompra & { peca: Peca })[] {
  return (db().prepare("SELECT * FROM pedidos_compra WHERE prestador_id = ? ORDER BY id DESC").all(prestadorId) as unknown as PedidoCompra[]).map((p) => ({ ...p, peca: obterPeca(p.peca_id)! }));
}

export function criarPedidoCompra(prestadorId: number, pecaId: number, quantidade: number): number {
  const r = db()
    .prepare("INSERT INTO pedidos_compra (prestador_id, peca_id, quantidade, status, criado_em) VALUES (?,?,?,'pedido',?)")
    .run(prestadorId, pecaId, quantidade, agora());
  return Number(r.lastInsertRowid);
}

// Entrega do pedido: entrada automática no estoque com nota (seção 7.2).
export function receberPedidoCompra(id: number, prestadorId: number) {
  const p = db().prepare("SELECT * FROM pedidos_compra WHERE id = ? AND prestador_id = ? AND status = 'pedido'").get(id, prestadorId) as unknown as PedidoCompra | undefined;
  if (!p) return;
  const peca = obterPeca(p.peca_id)!;
  db().prepare("UPDATE pedidos_compra SET status = 'entregue' WHERE id = ?").run(id);
  if (p.os_id) return; // peça da OS vai direto para o carro, não para a prateleira
  const existente = db().prepare("SELECT id FROM estoque WHERE prestador_id = ? AND familia = ? AND linha = ?").get(prestadorId, peca.familia, peca.linha) as { id: number } | undefined;
  if (existente) movimentarEstoque(existente.id, "entrada", p.quantidade, null, `Compra #${id} (NF ${peca.codigo})`);
  else
    criarItemEstoque({
      prestador_id: prestadorId,
      nome: `${peca.familia} ${peca.marca}`,
      codigo: peca.codigo,
      marca: peca.marca,
      linha: peca.linha,
      quantidade: p.quantidade,
      unidade: "un",
      custo: peca.preco,
      preco_venda: peca.preco,
      minimo: 1,
      familia: peca.familia,
    });
}

export function devolverPedidoCompra(id: number, prestadorId: number) {
  db().prepare("UPDATE pedidos_compra SET status = 'devolvido' WHERE id = ? AND prestador_id = ?").run(id, prestadorId);
}

// Retorno de equipamento com dados reais da região (seção 7.6): buscas do serviço nos últimos 90 dias.
export function demandaServico(servicoId: number): number {
  const r = db().prepare("SELECT COUNT(*) AS n FROM ordens WHERE servico_id = ? AND criado_em >= datetime('now', '-90 days')").get(servicoId) as { n: number };
  return r.n;
}

// ---------- Financeiro (seção 7.4) ----------
export function resumoFinanceiro(prestadorId: number) {
  const ordens = listarOSDoPrestador(prestadorId);
  const mes = new Date().toISOString().slice(0, 7);
  const concluidasMes = ordens.filter((o) => o.status === "concluida" && o.atualizado_em.startsWith(mes));
  let entradas = 0;
  let comissoes = 0;
  const aReceber: { os: OSCompleta; valor: number; credito: string }[] = [];
  for (const o of concluidasMes) {
    const r = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto });
    entradas += r.subtotal - r.pecas; // peças são pagas direto à autopeça
    comissoes += r.taxaApp;
  }
  for (const o of ordens.filter((x) => x.status === "concluida" && x.pagamento === "liberado")) {
    const r = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto });
    const credito = somarDias(o.atualizado_em, 14);
    if (credito >= new Date().toISOString().slice(0, 10)) aReceber.push({ os: o, valor: r.subtotal - r.pecas, credito });
  }
  const contas = db().prepare("SELECT * FROM contas_pagar WHERE prestador_id = ? ORDER BY pago, vencimento").all(prestadorId) as unknown as ContaPagar[];
  const saidas = contas.filter((c) => c.vencimento.startsWith(mes)).reduce((s, c) => s + c.valor, 0);
  const porDia = [0, 0, 0, 0, 0, 0, 0];
  for (const o of ordens.filter((x) => x.status === "concluida")) porDia[new Date(o.data_agendada + "T12:00:00Z").getUTCDay()]++;
  return { mes, entradas, saidas, lucro: entradas - saidas, comissoes, aReceber, contas, porDia, concluidasMes: concluidasMes.length };
}

export function criarContaPagar(d: { prestador_id: number; descricao: string; valor: number; vencimento: string }) {
  db().prepare("INSERT INTO contas_pagar (prestador_id, descricao, valor, vencimento, pago) VALUES (?,?,?,?,0)").run(d.prestador_id, d.descricao, d.valor, d.vencimento);
}

export function pagarConta(id: number, prestadorId: number) {
  db().prepare("UPDATE contas_pagar SET pago = 1 WHERE id = ? AND prestador_id = ?").run(id, prestadorId);
}

// ---------- Postos (seção 8.8) ----------
export function listarPostos(cliente?: Cliente): (Posto & { prestador: Prestador; distancia: number })[] {
  return (db().prepare("SELECT * FROM postos").all() as unknown as Posto[])
    .map((p) => {
      const prestador = obterPrestador(p.prestador_id)!;
      return { ...p, prestador, distancia: cliente ? distanciaCliente(cliente, prestador.lat, prestador.lng) : 0 };
    })
    .sort((a, b) => a.distancia - b.distancia);
}

export function obterPostoDoPrestador(prestadorId: number): Posto | undefined {
  return db().prepare("SELECT * FROM postos WHERE prestador_id = ?").get(prestadorId) as unknown as Posto | undefined;
}

export function atualizarPrecosPosto(prestadorId: number, d: { gasolina: number; etanol: number; diesel: number; recarga_eletrica: boolean }) {
  const existe = obterPostoDoPrestador(prestadorId);
  if (existe) {
    db().prepare("UPDATE postos SET gasolina = ?, etanol = ?, diesel = ?, recarga_eletrica = ?, atualizado_em = ? WHERE prestador_id = ?").run(d.gasolina, d.etanol, d.diesel, d.recarga_eletrica ? 1 : 0, agora(), prestadorId);
  } else {
    db().prepare("INSERT INTO postos (prestador_id, gasolina, etanol, diesel, recarga_eletrica, atualizado_em) VALUES (?,?,?,?,?,?)").run(prestadorId, d.gasolina, d.etanol, d.diesel, d.recarga_eletrica ? 1 : 0, agora());
  }
}

// ---------- Laudos / app do vistoriador (seção 8.10) ----------
export interface LaudoCompleto extends Laudo {
  veiculo: Veiculo;
  prestador: Prestador;
  solicitante: Cliente;
}

function completarLaudo(l: Laudo): LaudoCompleto {
  return { ...l, veiculo: obterVeiculo(l.veiculo_id)!, prestador: obterPrestador(l.prestador_id)!, solicitante: obterCliente(l.solicitante_id)! };
}

export function solicitarLaudo(d: { veiculo_id: number; prestador_id: number; tipo: TipoLaudo; solicitante_id: number; data_agendada: string }): number {
  const r = db()
    .prepare("INSERT INTO laudos (veiculo_id, prestador_id, tipo, resultado, checklist, observacoes, solicitante_id, data_agendada, data) VALUES (?,?,?,'pendente','{}','',?,?,?)")
    .run(d.veiculo_id, d.prestador_id, d.tipo, d.solicitante_id, d.data_agendada, agora());
  return Number(r.lastInsertRowid);
}

export function emitirLaudo(id: number, prestadorId: number, resultado: "aprovado" | "reprovado", checklist: Record<string, boolean>, observacoes: string) {
  const l = db().prepare("SELECT * FROM laudos WHERE id = ? AND prestador_id = ?").get(id, prestadorId) as unknown as Laudo | undefined;
  if (!l) return;
  db().prepare("UPDATE laudos SET resultado = ?, checklist = ?, observacoes = ?, data = ? WHERE id = ?").run(resultado, JSON.stringify(checklist), observacoes, agora(), id);
  if (l.tipo === "cautelar") db().prepare("UPDATE veiculos SET certificado = ? WHERE id = ?").run(resultado === "aprovado" ? 1 : 0, l.veiculo_id);
  if (l.tipo === "cautelar") {
    // O selo muda a classificação dos anúncios do carro que já estão no ar (sem defeitos declarados e com fotos no padrão).
    if (resultado === "aprovado") db().prepare("UPDATE anuncios SET classificacao = 'certificado' WHERE veiculo_id = ? AND status = 'ativo' AND classificacao = 'bom_estado' AND fotos_padrao = 1").run(l.veiculo_id);
    else db().prepare("UPDATE anuncios SET classificacao = 'bom_estado' WHERE veiculo_id = ? AND classificacao = 'certificado'").run(l.veiculo_id);
  }
}

export function listarLaudosDoPrestador(prestadorId: number): LaudoCompleto[] {
  return (db().prepare("SELECT * FROM laudos WHERE prestador_id = ? ORDER BY CASE resultado WHEN 'pendente' THEN 0 ELSE 1 END, id DESC").all(prestadorId) as unknown as Laudo[]).map(completarLaudo);
}

export function listarLaudosDoVeiculo(veiculoId: number): LaudoCompleto[] {
  return (db().prepare("SELECT * FROM laudos WHERE veiculo_id = ? ORDER BY id DESC").all(veiculoId) as unknown as Laudo[]).map(completarLaudo);
}

export function listarLaudosDoCliente(clienteId: number): LaudoCompleto[] {
  return (db().prepare("SELECT * FROM laudos WHERE solicitante_id = ? ORDER BY id DESC").all(clienteId) as unknown as Laudo[]).map(completarLaudo);
}

// ---------- Venda de veículos (seção 9) ----------
export interface AnuncioCompleto extends Anuncio {
  veiculo: Veiculo;
  vendedor: Cliente;
  defeitosLista: { chave: string; nome: string; custo: number }[];
  custoReparos: number;
  servicosNoApp: number;
  mensagens: (Mensagem & { de_nome: string })[];
  faixaEstimada: [number, number];
  ehGaragem: boolean;
}

function completarAnuncio(a: Anuncio): AnuncioCompleto {
  const veiculo = obterVeiculo(a.veiculo_id)!;
  const vendedor = obterCliente(a.vendedor_id)!;
  let chaves: string[] = [];
  try {
    chaves = JSON.parse(a.defeitos) as string[];
  } catch {
    chaves = [];
  }
  const defeitosLista = DEFEITOS_REPASSE.filter(([c]) => chaves.includes(c)).map(([chave, nome, custo]) => ({ chave, nome, custo }));
  const servicosNoApp = (db().prepare("SELECT COUNT(*) AS n FROM ordens WHERE veiculo_id = ? AND status = 'concluida'").get(a.veiculo_id) as { n: number }).n;
  const mensagens = db()
    .prepare("SELECT m.*, c.nome AS de_nome FROM mensagens m JOIN clientes c ON c.id = m.de_cliente_id WHERE m.anuncio_id = ? ORDER BY m.id")
    .all(a.id) as unknown as (Mensagem & { de_nome: string })[];
  // Faixa estimada: referência simples (não é Fipe) em torno do preço pedido.
  const faixaEstimada: [number, number] = [Math.round(a.preco * 0.92), Math.round(a.preco * 1.05)];
  return {
    ...a,
    veiculo,
    vendedor,
    defeitosLista,
    custoReparos: defeitosLista.reduce((s, d) => s + d.custo, 0),
    servicosNoApp,
    mensagens,
    faixaEstimada,
    ehGaragem: vendedor.documento.includes("/"),
  };
}

export function listarAnuncios(filtro: { texto?: string; classificacao?: ClassificacaoAnuncio; anoMin?: number; kmMax?: number } = {}): AnuncioCompleto[] {
  const lista = (db().prepare("SELECT * FROM anuncios WHERE status = 'ativo' ORDER BY id DESC").all() as unknown as Anuncio[]).map(completarAnuncio);
  const t = (filtro.texto ?? "").toLowerCase();
  return lista.filter(
    (a) =>
      (!t || `${a.veiculo.marca} ${a.veiculo.modelo}`.toLowerCase().includes(t)) &&
      (!filtro.classificacao || a.classificacao === filtro.classificacao) &&
      (!filtro.anoMin || a.veiculo.ano >= filtro.anoMin) &&
      (!filtro.kmMax || a.veiculo.km_atual <= filtro.kmMax)
  );
}

export function obterAnuncio(id: number): AnuncioCompleto | undefined {
  const a = db().prepare("SELECT * FROM anuncios WHERE id = ?").get(id) as unknown as Anuncio | undefined;
  return a ? completarAnuncio(a) : undefined;
}

export function listarAnunciosDoVendedor(clienteId: number): AnuncioCompleto[] {
  return (db().prepare("SELECT * FROM anuncios WHERE vendedor_id = ? ORDER BY id DESC").all(clienteId) as unknown as Anuncio[]).map(completarAnuncio);
}

export function criarAnuncio(d: { veiculo_id: number; vendedor_id: number; preco: number; defeitos: string[]; descricao: string; fotos_padrao: boolean }): number {
  const v = obterVeiculo(d.veiculo_id)!;
  // Classificação automática: cautelar aprovada e fotos no padrão -> Certificado; defeitos marcados -> Repasse; senão Bom estado.
  const classificacao: ClassificacaoAnuncio = d.defeitos.length > 0 ? "repasse" : v.certificado === 1 && d.fotos_padrao ? "certificado" : "bom_estado";
  const r = db()
    .prepare("INSERT INTO anuncios (veiculo_id, vendedor_id, preco, classificacao, defeitos, descricao, fotos_padrao, status, criado_em) VALUES (?,?,?,?,?,?,?,'ativo',?)")
    .run(d.veiculo_id, d.vendedor_id, d.preco, classificacao, JSON.stringify(d.defeitos), d.descricao, d.fotos_padrao ? 1 : 0, agora());
  return Number(r.lastInsertRowid);
}

export function alterarStatusAnuncio(id: number, vendedorId: number, status: Anuncio["status"]) {
  db().prepare("UPDATE anuncios SET status = ? WHERE id = ? AND vendedor_id = ?").run(status, id, vendedorId);
}

export function enviarMensagem(anuncioId: number, deClienteId: number, texto: string, proposta: number, paraClienteId: number) {
  db().prepare("INSERT INTO mensagens (anuncio_id, de_cliente_id, para_cliente_id, texto, proposta_valor, data) VALUES (?,?,?,?,?,?)").run(anuncioId, deClienteId, paraClienteId, texto, proposta, agora());
}

export function anunciosComMensagensDoCliente(clienteId: number): AnuncioCompleto[] {
  const ids = (db().prepare("SELECT DISTINCT anuncio_id FROM mensagens WHERE de_cliente_id = ?").all(clienteId) as { anuncio_id: number }[]).map((x) => x.anuncio_id);
  return ids.map((id) => obterAnuncio(id)).filter((a): a is AnuncioCompleto => !!a && a.vendedor_id !== clienteId);
}

// ---------- Administração ----------
export function resumoAdmin() {
  const n = (sql: string) => (db().prepare(sql).get() as { n: number }).n;
  const hoje = new Date().toISOString().slice(0, 10);
  return {
    clientes: n("SELECT COUNT(*) AS n FROM clientes"),
    premium: n("SELECT COUNT(*) AS n FROM clientes WHERE premium = 1"),
    veiculos: n("SELECT COUNT(*) AS n FROM veiculos"),
    prestadores: n("SELECT COUNT(*) AS n FROM prestadores"),
    ordens: n("SELECT COUNT(*) AS n FROM ordens"),
    osHoje: n(`SELECT COUNT(*) AS n FROM ordens WHERE data_agendada = '${hoje}' OR substr(criado_em,1,10) = '${hoje}'`),
    concluidas: n("SELECT COUNT(*) AS n FROM ordens WHERE status = 'concluida'"),
    pendentes: n("SELECT COUNT(*) AS n FROM ordens WHERE status = 'solicitada'"),
    retidos: n("SELECT COUNT(*) AS n FROM ordens WHERE pagamento = 'retido'"),
    avaliacoes: n("SELECT COUNT(*) AS n FROM avaliacoes"),
    chamadasAbertas: n("SELECT COUNT(*) AS n FROM chamadas WHERE status = 'aberta'"),
    categoriasEmAnalise: n("SELECT COUNT(*) AS n FROM categorias_personalizadas WHERE status <> 'aprovado'"),
    campanhasPendentes: n("SELECT COUNT(*) AS n FROM campanhas WHERE status = 'pendente'"),
    disputasAbertas: n("SELECT COUNT(*) AS n FROM disputas WHERE status = 'aberta'"),
    anunciosAtivos: n("SELECT COUNT(*) AS n FROM anuncios WHERE status = 'ativo'"),
  };
}

export function metricasQualidade(): { prestador: Prestador; stats: EstatisticasPrestador; alertas: string[] }[] {
  return listarPrestadores()
    .filter((p) => !["autopeca", "posto"].includes(p.categoria))
    .map((p) => {
      const stats = estatisticasPrestador(p.id);
      const alertas: string[] = [];
      if (stats.retificacoes >= 2) alertas.push("Retificações frequentes");
      if (stats.atrasados >= 1) alertas.push("Entregas atrasadas");
      if (stats.taxaAceitacao !== null && stats.taxaAceitacao < 0.6) alertas.push("Baixa aceitação de OS");
      if (stats.mediaAvaliacao !== null && stats.mediaAvaliacao < 3.5) alertas.push("Avaliação baixa");
      if (stats.eficiencia !== null && stats.eficiencia < 0.7) alertas.push("Tempo muito acima do padrão");
      return { prestador: p, stats, alertas };
    })
    .sort((a, b) => b.alertas.length - a.alertas.length);
}

// ---------- Perfil do prestador e catálogo da autopeça ----------
export function atualizarPerfilPrestador(id: number, d: { valor_hora: number; descricao: string; especialidades: string[] }) {
  db().prepare("UPDATE prestadores SET valor_hora = ?, descricao = ?, especialidades = ? WHERE id = ?").run(d.valor_hora, d.descricao, JSON.stringify(d.especialidades), id);
}

export function listarPecasDaAutopeca(autopecaId: number): Peca[] {
  return db().prepare("SELECT * FROM pecas WHERE autopeca_id = ? ORDER BY familia, linha").all(autopecaId) as unknown as Peca[];
}

export function salvarPecaDaAutopeca(autopecaId: number, d: Omit<Peca, "id" | "autopeca_id">, pecaId?: number) {
  if (pecaId) {
    db()
      .prepare("UPDATE pecas SET familia=?, linha=?, marca=?, codigo=?, preco=?, garantia_meses=?, estoque=?, seguranca=?, prazo_dias=? WHERE id = ? AND autopeca_id = ?")
      .run(d.familia, d.linha, d.marca, d.codigo, d.preco, d.garantia_meses, d.estoque, d.seguranca, d.prazo_dias, pecaId, autopecaId);
    return;
  }
  db()
    .prepare("INSERT INTO pecas (autopeca_id, familia, linha, marca, codigo, preco, garantia_meses, estoque, seguranca, prazo_dias) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .run(autopecaId, d.familia, d.linha, d.marca, d.codigo, d.preco, d.garantia_meses, d.estoque, d.seguranca, d.prazo_dias);
}
