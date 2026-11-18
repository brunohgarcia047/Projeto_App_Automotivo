// Análises do administrador: só LEITURA dos dados que já existem (OS, disputas, aprovações, prestadores).
// Nada aqui altera regra de negócio, preço, comissão ou prazo; serve para o admin enxergar e priorizar.
import { db } from "./db";
import { listarDisputas, metricasQualidade, resumoAdmin, listarTodasOS, estatisticasPrestador, type OSCompleta } from "./repo";
import { calcularOrcamento } from "./orcamento";
import type { Disputa } from "./tipos";

const DIA = 86400000;
const diasDesde = (iso: string) => Math.max(0, (Date.now() - new Date(iso).getTime()) / DIA);

export interface Pendencia {
  prio: 1 | 2 | 3;
  tipo: "disputa" | "pagamento" | "aprovacao" | "orcamento" | "prestador" | "pedido";
  titulo: string;
  detalhe: string;
  href: string;
  rotulo: string;
  ordem: number; // menor = mais urgente dentro da mesma prioridade
}

export const TIPO_DISPUTA_LABEL: Record<Disputa["tipo"], string> = {
  avaria_saida: "Avaria na saída",
  avaliacao: "Contestação de avaliação",
  atraso: "Atraso",
  estorno: "Estorno",
};

const idade = (d: number) => (d < 1 ? "hoje" : d < 2 ? "há 1 dia" : `há ${Math.floor(d)} dias`);

// Tudo o que está esperando uma ação do administrador, do mais urgente para o menos.
export function pendenciasCentral(): Pendencia[] {
  const lista: Pendencia[] = [];
  const hoje = Date.now();

  for (const d of listarDisputas().filter((x) => x.status === "aberta")) {
    const dias = diasDesde(d.criado_em);
    lista.push({
      prio: dias >= 2 ? 1 : 2, ordem: -dias, tipo: "disputa",
      titulo: `${TIPO_DISPUTA_LABEL[d.tipo]} · OS #${d.os_id}`,
      detalhe: `${d.os.cliente.nome} × ${d.os.prestador.nome} · aberta ${idade(dias)}`,
      href: "/admin/disputas", rotulo: "Analisar",
    });
  }

  for (const o of listarTodasOS()) {
    const dias = diasDesde(o.atualizado_em);
    if (o.pagamento === "retido" && o.status === "pronta") {
      const total = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).total;
      lista.push({
        prio: dias >= 1 ? 2 : 3, ordem: -dias, tipo: "pagamento",
        titulo: `Pagamento retido da OS #${o.id}`,
        detalhe: `${o.prestador.nome} · pronta ${idade(dias)}, aguardando o cliente aprovar a saída`,
        href: `/admin/os/${o.id}`, rotulo: "Ver OS",
      });
      void total;
    }
    if (o.status === "orcamento_enviado" && dias >= 3) {
      lista.push({
        prio: 2, ordem: -dias, tipo: "orcamento",
        titulo: `Orçamento parado na OS #${o.id}`,
        detalhe: `${o.cliente.nome} · ${o.prestador.nome} · enviado ${idade(dias)} sem resposta`,
        href: `/admin/os/${o.id}`, rotulo: "Ver OS",
      });
    }
    if (o.status === "solicitada" && dias >= 1) {
      lista.push({
        prio: 3, ordem: -dias, tipo: "pedido",
        titulo: `Pedido sem resposta da OS #${o.id}`,
        detalhe: `${o.prestador.nome} ainda não confirmou · solicitado ${idade(dias)}`,
        href: `/admin/os/${o.id}`, rotulo: "Ver OS",
      });
    }
  }

  const camp = db().prepare("SELECT c.id, c.titulo, c.tipo, c.criado_em, p.nome FROM campanhas c JOIN prestadores p ON p.id = c.prestador_id WHERE c.status = 'pendente'").all() as unknown as { id: number; titulo: string; tipo: string; criado_em: string; nome: string }[];
  for (const c of camp) {
    const dias = diasDesde(c.criado_em);
    lista.push({ prio: 3, ordem: -dias, tipo: "aprovacao", titulo: `Campanha: ${c.titulo}`, detalhe: `${c.nome} · enviada ${idade(dias)}`, href: "/admin/aprovacoes", rotulo: "Revisar" });
  }
  const cats = db().prepare("SELECT c.nome, c.criado_em, p.nome AS prestador FROM categorias_personalizadas c JOIN prestadores p ON p.id = c.prestador_id WHERE c.status <> 'aprovado'").all() as unknown as { nome: string; criado_em: string; prestador: string }[];
  for (const c of cats) {
    const dias = diasDesde(c.criado_em);
    lista.push({ prio: 3, ordem: -dias, tipo: "aprovacao", titulo: `Nova categoria: ${c.nome}`, detalhe: `${c.prestador} · enviada ${idade(dias)}`, href: "/admin/aprovacoes", rotulo: "Revisar" });
  }

  for (const m of metricasQualidade().filter((x) => x.alertas.length >= 2)) {
    lista.push({ prio: 2, ordem: -m.alertas.length, tipo: "prestador", titulo: `${m.prestador.nome} em alerta de qualidade`, detalhe: m.alertas.join(", "), href: "/admin/metricas", rotulo: "Ver métricas" });
  }
  void hoje;
  return lista.sort((a, b) => a.prio - b.prio || a.ordem - b.ordem);
}

// Funil das ordens de serviço: de quantos pedidos até quantos terminaram sem disputa.
export function funilOS() {
  const ordens = listarTodasOS();
  const comOrcamento = new Set(["orcamento_enviado", "orcamento_aprovado", "orcamento_recusado", "em_andamento", "retificacao_pendente", "pronta", "concluida"]);
  const aprovados = new Set(["orcamento_aprovado", "em_andamento", "retificacao_pendente", "pronta", "concluida"]);
  const concluidas = ordens.filter((o) => o.status === "concluida");
  const comDisputa = new Set((db().prepare("SELECT DISTINCT os_id FROM disputas").all() as { os_id: number }[]).map((x) => x.os_id));
  return [
    { etapa: "Pedidos", n: ordens.length },
    { etapa: "Com orçamento enviado", n: ordens.filter((o) => comOrcamento.has(o.status)).length },
    { etapa: "Orçamento aprovado", n: ordens.filter((o) => aprovados.has(o.status)).length },
    { etapa: "Concluídas", n: concluidas.length },
    { etapa: "Concluídas sem disputa", n: concluidas.filter((o) => !comDisputa.has(o.id)).length },
  ];
}

// Indicadores de saúde da plataforma.
export function saudeOperacao() {
  const r = resumoAdmin();
  const total = (db().prepare("SELECT COUNT(*) AS n FROM disputas").get() as { n: number }).n;
  const prest = metricasQualidade();
  const com3 = prest.filter((m) => estatisticasPrestador(m.prestador.id).totalAvaliacoes >= 3).length;
  return {
    taxaDisputa: r.ordens ? total / r.ordens : 0,
    disputasTotal: total,
    ordens: r.ordens,
    prestadoresComAvaliacoes: prest.length ? com3 / prest.length : 0,
    prestadoresTotal: prest.length,
    prestadoresComAlerta: prest.filter((m) => m.alertas.length).length,
  };
}

export interface ResumoDisputas {
  total: number; abertas: number; resolvidas: number; taxa: number;
  idadeMediaAbertasDias: number;
  porTipo: { tipo: string; n: number; abertas: number }[];
  porPrestador: { id: number; nome: string; n: number; os: number; taxa: number }[];
  desfecho: { liberado: number; estornado: number; outro: number };
}

export function resumoDisputas(): ResumoDisputas {
  const todas = listarDisputas();
  const abertas = todas.filter((d) => d.status === "aberta");
  const porTipoMap = new Map<string, { n: number; abertas: number }>();
  for (const d of todas) {
    const x = porTipoMap.get(d.tipo) ?? { n: 0, abertas: 0 };
    x.n++; if (d.status === "aberta") x.abertas++;
    porTipoMap.set(d.tipo, x);
  }
  const porPrest = new Map<number, { nome: string; n: number }>();
  for (const d of todas) {
    const x = porPrest.get(d.os.prestador_id) ?? { nome: d.os.prestador.nome, n: 0 };
    x.n++; porPrest.set(d.os.prestador_id, x);
  }
  const osPorPrest = db().prepare("SELECT prestador_id, COUNT(*) AS n FROM ordens GROUP BY prestador_id").all() as unknown as { prestador_id: number; n: number }[];
  const nOS = new Map(osPorPrest.map((x) => [x.prestador_id, x.n]));
  const resolvidas = todas.filter((d) => d.status === "resolvida");
  return {
    total: todas.length, abertas: abertas.length, resolvidas: resolvidas.length,
    taxa: saudeOperacao().taxaDisputa,
    idadeMediaAbertasDias: abertas.length ? abertas.reduce((s, d) => s + diasDesde(d.criado_em), 0) / abertas.length : 0,
    porTipo: [...porTipoMap.entries()].map(([tipo, v]) => ({ tipo, ...v })).sort((a, b) => b.n - a.n),
    porPrestador: [...porPrest.entries()].map(([id, v]) => ({ id, nome: v.nome, n: v.n, os: nOS.get(id) ?? 0, taxa: (nOS.get(id) ?? 0) ? v.n / (nOS.get(id) ?? 1) : 0 })).sort((a, b) => b.taxa - a.taxa),
    desfecho: {
      liberado: resolvidas.filter((d) => d.os.pagamento === "liberado").length,
      estornado: resolvidas.filter((d) => d.os.pagamento === "estornado").length,
      outro: resolvidas.filter((d) => !["liberado", "estornado"].includes(d.os.pagamento)).length,
    },
  };
}

// Contexto de uma disputa aberta: o que ajuda a decidir.
export function contextoDisputa(d: Disputa & { os: OSCompleta }) {
  const resumo = resumoDisputas();
  const doPrest = resumo.porPrestador.find((p) => p.id === d.os.prestador_id);
  const total = calcularOrcamento(d.os.itens, d.os.prestador.valor_hora, d.os.origem, { desconto: d.os.desconto }).total;
  const parecidas = listarDisputas().filter((x) => x.id !== d.id && x.tipo === d.tipo && x.status === "resolvida");
  const est = parecidas.filter((x) => x.os.pagamento === "estornado").length;
  const lib = parecidas.filter((x) => x.os.pagamento === "liberado").length;
  return { total, doPrestador: doPrest ?? { n: 1, os: 0, taxa: 0 }, mediaPlataforma: resumo.taxa, parecidas: parecidas.length, estornadas: est, liberadas: lib };
}
