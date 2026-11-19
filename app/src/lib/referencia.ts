// Consultas da base de referência de veículos. Uma função por necessidade de tela.
// Quem usa: cliente (meus veículos, alertas), prestador (OS, diagnóstico), frota (preventiva),
// compra e venda (anúncio e vender) e Admin (aprovações).
import { db, agora } from "./db";
import type { Veiculo } from "./tipos";

// ---------- Tipos ----------
export type Confianca = "manual" | "tecnica" | "mercado" | "oficina" | "confirmar" | "ia" | "sem_tag";

export interface RefModelo {
  id: string;
  posicao_ranking: number | null;
  marca: string;
  modelo: string;
  geracao: string;
  ano_inicio: number | null;
  ano_fim: number | null;
  motor: string;
  revisao_km: number | null;
  revisao_meses: number | null;
  oleo_litros: number | null;
  origem: string;
  status: string;
}

export interface RefCampo {
  campo: string;
  valor: string;
  confianca: Confianca;
  origem: string;
}

export interface RefDefeito {
  id: number;
  marca: string;
  modelo: string;
  defeito: string;
  versoes: string;
  sintoma: string;
  verificar: string;
  gravidade: "alta" | "media" | "baixa";
  origem: string;
  origem_texto: string;
  fonte: string;
}

export interface RefPadrao {
  id: string;
  item: string;
  recomendacao: string;
  quem_recomenda: string;
  lembrete_app: string;
  ressalva: string;
  fonte: string;
}

// ---------- Rótulos para a tela ----------
export const ROTULO_CAMPO: Record<string, string> = {
  comando: "Comando do motor",
  oleo_especificacao: "Óleo (especificação)",
  oleo_litros: "Óleo (litros com filtro)",
  revisao: "Revisão / troca de óleo",
  filtro_oleo: "Filtro de óleo",
  filtro_ar: "Filtro de ar",
  filtro_combustivel: "Filtro de combustível",
  filtro_cabine: "Filtro de cabine",
  correia: "Correia dentada / corrente",
  fluido_freio: "Fluido de freio",
  arrefecimento: "Líquido de arrefecimento",
  freios: "Freios",
  amortecedores: "Amortecedores",
  pneus: "Pneus (medida original)",
  palheta: "Palheta do limpador",
  observacoes: "Observações",
  pratica_oleo: "Prática de oficina: óleo e filtro",
  pratica_filtros: "Prática de oficina: filtros extras",
  pratica_fluido_freio: "Prática de oficina: fluido de freio",
  ressalva_app: "Ressalva",
};

export const ROTULO_CONFIANCA: Record<Confianca, string> = {
  manual: "Manual da montadora",
  tecnica: "Fonte técnica",
  mercado: "Referência de mercado",
  oficina: "Prática de oficina",
  confirmar: "A confirmar",
  ia: "Busca automática (em análise)",
  sem_tag: "",
};

export const ROTULO_ORIGEM_DEFEITO: Record<string, string> = {
  donos: "Relatos de donos",
  mecanicos: "Relato de mecânicos",
  compilacao_ia: "Compilação de terceiros (a conferir)",
  montadora: "Reconhecido pela montadora",
  mesma_mecanica: "Mesma mecânica de outro modelo",
  os: "Registrado em OS do app",
};

// Campos técnicos que cada perfil vê. As práticas de oficina e ressalvas ficam com o prestador e o Admin.
const CAMPOS_CLIENTE = ["oleo_especificacao", "oleo_litros", "revisao", "correia", "fluido_freio", "arrefecimento", "pneus", "palheta", "freios", "amortecedores", "filtro_ar", "filtro_cabine", "filtro_combustivel"];
const CAMPOS_ANUNCIO = ["comando", "oleo_especificacao", "revisao", "correia", "pneus"];

// ---------- Busca do modelo ----------
function normalizar(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Aceita "Onix", "Onix Plus LTZ", "HB20S 1.0 Turbo"... e escolhe o nome mais longo que bate (Onix Plus antes de Onix).
// Devolve todas as linhas daquele modelo que cobrem o ano (pode haver mais de um motor: o cliente ou o mecânico escolhe).
export function encontrarModelos(marca: string, modelo: string, ano?: number): RefModelo[] {
  const todos = db().prepare("SELECT * FROM ref_modelos WHERE status = 'aprovado'").all() as unknown as RefModelo[];
  const m = normalizar(marca);
  const nome = ` ${normalizar(modelo)} `;
  const daMarca = todos.filter((r) => normalizar(r.marca) === m || m === "");
  // Linhas como "Song Plus / Song Pro" valem para os dois nomes.
  const nomesDe = (r: RefModelo) => r.modelo.split("/").map((x) => normalizar(x)).filter(Boolean);
  let melhor = 0;
  for (const r of daMarca) for (const n of nomesDe(r)) if (nome.includes(` ${n} `) && n.length > melhor) melhor = n.length;
  if (melhor === 0) return [];
  const candidatos = daMarca.filter((r) => nomesDe(r).some((n) => n.length === melhor && nome.includes(` ${n} `)));
  if (!ano) return candidatos;
  const noAno = candidatos.filter((r) => (r.ano_inicio ?? 0) <= ano && (r.ano_fim ?? 9999) >= ano);
  return noAno.length > 0 ? noAno : candidatos;
}

// Liga o veículo do cliente a uma linha da base. Se houver só uma opção, liga sozinho.
export function vincularVeiculo(veiculo: Veiculo & { ref_modelo_id?: string | null }, refModeloId?: string): RefModelo | null {
  if (refModeloId) {
    db().prepare("UPDATE veiculos SET ref_modelo_id = ? WHERE id = ?").run(refModeloId, veiculo.id);
    return obterModelo(refModeloId);
  }
  if (veiculo.ref_modelo_id) return obterModelo(veiculo.ref_modelo_id);
  const opcoes = encontrarModelos(veiculo.marca, veiculo.modelo, veiculo.ano);
  if (opcoes.length === 1) {
    db().prepare("UPDATE veiculos SET ref_modelo_id = ? WHERE id = ?").run(opcoes[0].id, veiculo.id);
    return opcoes[0];
  }
  return null; // nenhum ou vários motores: a tela pede para escolher (ou dispara a busca da IA, quando existir)
}

export function obterModelo(id: string): RefModelo | null {
  return (db().prepare("SELECT * FROM ref_modelos WHERE id = ?").get(id) as unknown as RefModelo | undefined) ?? null;
}

export function camposDoModelo(id: string): RefCampo[] {
  return db().prepare("SELECT campo, valor, confianca, origem FROM ref_campos WHERE modelo_id = ?").all(id) as unknown as RefCampo[];
}

// ---------- Ficha técnica por perfil ----------
export type Perfil = "cliente" | "prestador" | "anuncio" | "admin";

export function fichaTecnica(id: string, perfil: Perfil): { modelo: RefModelo; campos: (RefCampo & { rotulo: string; rotuloConfianca: string })[] } | null {
  const modelo = obterModelo(id);
  if (!modelo) return null;
  const todos = camposDoModelo(id);
  const lista = perfil === "cliente" ? CAMPOS_CLIENTE : perfil === "anuncio" ? CAMPOS_ANUNCIO : Object.keys(ROTULO_CAMPO);
  const campos = lista
    .map((c) => todos.find((x) => x.campo === c))
    .filter((c): c is RefCampo => !!c)
    .map((c) => ({ ...c, rotulo: ROTULO_CAMPO[c.campo] ?? c.campo, rotuloConfianca: ROTULO_CONFIANCA[c.confianca] ?? "" }));
  return { modelo, campos };
}

// ---------- Plano preventivo ----------
// Intervalo de troca de óleo usado nos alertas. Sem dado da montadora, vale a prática de oficina (10.000 km ou 6 meses),
// sempre indicada como prática, nunca como regra da montadora.
export function intervaloOleo(id: string | null): { km: number; meses: number; origem: "montadora" | "pratica" } {
  const m = id ? obterModelo(id) : null;
  if (m?.revisao_km) return { km: m.revisao_km, meses: m.revisao_meses ?? 12, origem: "montadora" };
  return { km: 10000, meses: 6, origem: "pratica" };
}

export function padroesGerais(): RefPadrao[] {
  return db().prepare("SELECT * FROM ref_padroes").all() as unknown as RefPadrao[];
}

// ---------- Defeitos crônicos ----------
// Relatos de compilações feitas com IA (au7o) ficam fora do anúncio de venda até o Admin conferir e trocar a origem.
export const MOSTRAR_COMPILACAO_NO_ANUNCIO = false;

const ORDEM_GRAVIDADE = { alta: 3, media: 2, baixa: 1 } as const;

function defeitosPorNome(daMarca: RefDefeito[], modelo: string): RefDefeito[] {
  const nome = ` ${normalizar(modelo)} `;
  let melhor = 0;
  for (const d of daMarca) {
    const n = normalizar(d.modelo);
    if (nome.includes(` ${n} `) && n.length > melhor) melhor = n.length;
  }
  return daMarca.filter((d) => normalizar(d.modelo).length === melhor && nome.includes(` ${normalizar(d.modelo)} `));
}

const PALAVRAS_COMUNS = new Set(["motor", "versoes", "mesmos", "pontos", "falhas", "problemas", "defeitos", "linha", "sistema", "cambio"]);
function palavrasChave(texto: string): string[] {
  return normalizar(texto).split(" ").filter((p) => p.length >= 5 && !PALAVRAS_COMUNS.has(p));
}

export function defeitosDoModelo(marca: string, modelo: string, opcoes?: { perfil?: Perfil; gravidadeMinima?: "alta" | "media" | "baixa" }): RefDefeito[] {
  const min = ORDEM_GRAVIDADE[opcoes?.gravidadeMinima ?? "baixa"];
  const todos = db().prepare("SELECT * FROM ref_defeitos WHERE status = 'aprovado'").all() as unknown as RefDefeito[];
  const daMarca = todos.filter((d) => normalizar(d.marca) === normalizar(marca));
  const proprios = defeitosPorNome(daMarca, modelo);
  // Linha "Mesma mecânica do modelo indicado (Onix/Tracker)": traz os defeitos desses modelos, mesmo de outra marca (Toro/Renegade, 208/C3).
  const lista: RefDefeito[] = [];
  for (const d of proprios) {
    const ref = d.origem === "mesma_mecanica" ? d.origem_texto.match(/\(([^)]+)\)/)?.[1] : undefined;
    // Só herda os defeitos que a linha cita (ex.: "Correia banhada a óleo; ar-condicionado" puxa esses dois do Onix).
    const chaves = palavrasChave(d.defeito);
    const herdados = ref
      ? ref
          .split("/")
          .flatMap((n) => defeitosPorNome(todos, n.trim()))
          .filter((x) => x.origem !== "mesma_mecanica" && palavrasChave(x.defeito).some((p) => chaves.includes(p)))
      : [];
    // Linha que só redireciona ("Ver Onix") sai quando os defeitos de origem foram encontrados.
    if (!(herdados.length > 0 && d.sintoma.startsWith("Ver "))) lista.push(d);
    for (const h of herdados)
      if (!lista.some((x) => x.id === h.id)) lista.push({ ...h, origem_texto: `Mesma mecânica do ${h.modelo} (${h.origem_texto})` });
  }
  return lista
    .filter((d) => ORDEM_GRAVIDADE[d.gravidade] >= min)
    .filter((d) => opcoes?.perfil !== "anuncio" || MOSTRAR_COMPILACAO_NO_ANUNCIO || d.origem !== "compilacao_ia")
    .sort((a, b) => ORDEM_GRAVIDADE[b.gravidade] - ORDEM_GRAVIDADE[a.gravidade]);
}

// ---------- Ajustes vindos de OS (aprendizado da base) ----------
export function sugerirAjuste(d: { modeloId: string; campo: string; valorSugerido: string; motivo: string; prova: string; osId?: number; autorTipo: "prestador" | "cliente"; autorId: number }): number {
  const atual = camposDoModelo(d.modeloId).find((c) => c.campo === d.campo);
  const r = db()
    .prepare(
      "INSERT INTO ref_sugestoes (modelo_id, campo, valor_atual, valor_sugerido, motivo, prova, os_id, autor_tipo, autor_id, status, criado_em) VALUES (?,?,?,?,?,?,?,?,?,'pendente',?)"
    )
    .run(d.modeloId, d.campo, atual?.valor ?? "", d.valorSugerido, d.motivo, d.prova, d.osId ?? null, d.autorTipo, d.autorId, agora());
  return Number(r.lastInsertRowid);
}

export function sugestoesPendentes() {
  return db()
    .prepare(
      `SELECT s.*, m.marca, m.modelo, m.motor, m.geracao FROM ref_sugestoes s JOIN ref_modelos m ON m.id = s.modelo_id
       WHERE s.status = 'pendente' ORDER BY s.criado_em`
    )
    .all();
}

// Quantas sugestões iguais já chegaram (de autores diferentes). Ajuda o Admin a decidir.
export function sugestoesIguais(modeloId: string, campo: string, valor: string): number {
  const r = db()
    .prepare("SELECT COUNT(DISTINCT autor_tipo || autor_id) AS n FROM ref_sugestoes WHERE modelo_id = ? AND campo = ? AND valor_sugerido = ?")
    .get(modeloId, campo, valor) as { n: number };
  return r.n;
}

// Admin aprova: o campo passa a valer para todos, marcado como ajuste de OS. Recusa: nada muda.
export function decidirSugestao(id: number, aprovar: boolean, confianca: Confianca = "oficina") {
  const s = db().prepare("SELECT * FROM ref_sugestoes WHERE id = ?").get(id) as { modelo_id: string; campo: string; valor_sugerido: string; status: string } | undefined;
  if (!s || s.status !== "pendente") return;
  db().prepare("UPDATE ref_sugestoes SET status = ?, decidido_em = ? WHERE id = ?").run(aprovar ? "aprovada" : "recusada", agora(), id);
  if (!aprovar) return;
  db()
    .prepare(
      `INSERT INTO ref_campos (modelo_id, campo, valor, confianca, origem, atualizado_em) VALUES (?,?,?,?,'ajuste_os',?)
       ON CONFLICT(modelo_id, campo) DO UPDATE SET valor = excluded.valor, confianca = excluded.confianca, origem = 'ajuste_os', atualizado_em = excluded.atualizado_em`
    )
    .run(s.modelo_id, s.campo, s.valor_sugerido, confianca, agora());
  // Os litros de óleo também ficam como número na linha do modelo (usado nos orçamentos).
  if (s.campo === "oleo_litros") {
    const n = Number(s.valor_sugerido.replace(",", ".").replace(/[^0-9.]/g, ""));
    if (Number.isFinite(n) && n > 0) db().prepare("UPDATE ref_modelos SET oleo_litros = ? WHERE id = ?").run(n, s.modelo_id);
  }
}

// Mecânico registra um defeito visto na OS. Entra em análise; o Admin aprova para aparecer aos outros.
export function registrarDefeitoDaOS(d: { marca: string; modelo: string; defeito: string; versoes: string; sintoma: string; verificar: string; gravidade: "alta" | "media" | "baixa"; osId: number }): number {
  const r = db()
    .prepare(
      `INSERT INTO ref_defeitos (posicao_ranking, marca, modelo, defeito, versoes, sintoma, verificar, gravidade, origem, origem_texto, fonte, status)
       VALUES (NULL,?,?,?,?,?,?,?,'os',?,'', 'em_analise')`
    )
    .run(d.marca, d.modelo, d.defeito, d.versoes, d.sintoma, d.verificar, d.gravidade, `OS ${d.osId}`);
  return Number(r.lastInsertRowid);
}

// ---------- Apoio às telas ----------
// Escolhe a linha da base para um veículo (cliente ou frota). Só devolve quando há uma única opção; senão null.
export function modeloUnico(marca: string, modelo: string, ano?: number): RefModelo | null {
  const o = encontrarModelos(marca, modelo, ano);
  return o.length === 1 ? o[0] : null;
}

// Marca do defeito já resolvido por uma OS concluída do carro (ex.: correia trocada). Compara palavras-chave do defeito com o nome do serviço.
export function defeitoResolvidoEmOS(veiculoId: number, defeito: RefDefeito): { osId: number; data: string } | null {
  const chaves = palavrasChave(defeito.defeito);
  if (chaves.length === 0) return null;
  const oss = db()
    .prepare("SELECT o.id, o.atualizado_em, s.nome FROM ordens o JOIN servicos s ON s.id = o.servico_id WHERE o.veiculo_id = ? AND o.status = 'concluida' ORDER BY o.atualizado_em DESC")
    .all(veiculoId) as unknown as { id: number; atualizado_em: string; nome: string }[];
  const achada = oss.find((o) => palavrasChave(o.nome).some((p) => chaves.includes(p)));
  return achada ? { osId: achada.id, data: achada.atualizado_em } : null;
}

// ---------- Admin: conferência da base ----------
export function defeitosEmAnalise(): RefDefeito[] {
  return db().prepare("SELECT * FROM ref_defeitos WHERE status = 'em_analise' ORDER BY id").all() as unknown as RefDefeito[];
}

export function decidirDefeito(id: number, aprovar: boolean) {
  db().prepare("UPDATE ref_defeitos SET status = ? WHERE id = ? AND status = 'em_analise'").run(aprovar ? "aprovado" : "recusado", id);
}

export function compilacaoAConferir(): RefDefeito[] {
  return db().prepare("SELECT * FROM ref_defeitos WHERE origem = 'compilacao_ia' AND status = 'aprovado' ORDER BY marca, modelo, id").all() as unknown as RefDefeito[];
}

// Admin conferiu com outra fonte: troca a origem e o item passa a aparecer no anúncio.
export function confirmarCompilacao(id: number, origem: "donos" | "mecanicos") {
  db().prepare("UPDATE ref_defeitos SET origem = ?, origem_texto = origem_texto || ' (conferido pelo Admin)' WHERE id = ? AND origem = 'compilacao_ia'").run(origem, id);
}

export function modelosParaEscolher(marca: string, modelo: string, ano?: number): RefModelo[] {
  return encontrarModelos(marca, modelo, ano);
}

// Dica para a busca de serviço: medida do pneu e litros de óleo do carro do cliente, para o orçamento já sair certo.
export function dicaDoServico(refModeloId: string | null, nomeServico: string): { texto: string; confianca: string } | null {
  if (!refModeloId) return null;
  const campos = camposDoModelo(refModeloId);
  const pega = (c: string) => campos.find((x) => x.campo === c);
  if (/pneu/i.test(nomeServico)) {
    const p = pega("pneus");
    return p ? { texto: `Medida original dos pneus: ${p.valor}`, confianca: ROTULO_CONFIANCA[p.confianca] } : null;
  }
  if (/[oó]leo/i.test(nomeServico)) {
    const m = obterModelo(refModeloId);
    const e = pega("oleo_especificacao");
    if (!m?.oleo_litros && !e) return null;
    const conf = (pega("oleo_litros") ?? e)!.confianca;
    return { texto: `Óleo do seu carro: ${m?.oleo_litros ? `${m.oleo_litros} litros com filtro` : "litros não informados"}${e ? ` · ${e.valor}` : ""}`, confianca: ROTULO_CONFIANCA[conf] };
  }
  return null;
}
