// Camada de banco de dados isolada. Usa o SQLite embutido no Node.js
// (sem dependências externas). Se o projeto crescer, troca-se este
// arquivo por Postgres/Prisma sem mexer nas telas.
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { semearReferencia } from "./seed-referencia";
import { VERSAO_SCHEMA, apagarTudo, criarTabelas, semearDados, versaoAtual } from "./schema";
import { CONFIG_PADRAO, type ChaveConfig } from "./config";
import { CONFIG_ORCAMENTO } from "./orcamento";
import { PESOS_RANKING } from "./ranking";

const CAMINHO = path.join(process.cwd(), "data", "app.db");

declare global {
  // eslint-disable-next-line no-var
  var __db: DatabaseSync | undefined;
}

export function db(): DatabaseSync {
  if (!globalThis.__db) {
    fs.mkdirSync(path.dirname(CAMINHO), { recursive: true });
    const conexao = new DatabaseSync(CAMINHO, { timeout: 10000 });
    conexao.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    if (versaoAtual(conexao) !== VERSAO_SCHEMA) {
      // Estrutura mudou: recria o banco do protótipo com os dados de exemplo.
      apagarTudo(conexao);
    }
    criarTabelas(conexao);
    semearDados(conexao);
    semearReferencia(conexao);
    globalThis.__db = conexao;
    carregarConfig();
  }
  return globalThis.__db;
}

export function agora(): string {
  return new Date().toISOString();
}

// ---------- Configuração (regras, taxas e aparência) ----------
export function obterConfig(): Record<ChaveConfig, string> {
  const linhas = db().prepare("SELECT chave, valor FROM config").all() as { chave: string; valor: string }[];
  const cfg = { ...CONFIG_PADRAO } as Record<ChaveConfig, string>;
  for (const l of linhas) if (l.chave in cfg) cfg[l.chave as ChaveConfig] = l.valor;
  return cfg;
}

export function numeroConfig(chave: ChaveConfig): number {
  const v = Number(obterConfig()[chave]);
  return Number.isFinite(v) ? v : Number(CONFIG_PADRAO[chave]);
}

export function salvarConfig(valores: Partial<Record<ChaveConfig, string>>) {
  const up = db().prepare("INSERT OR REPLACE INTO config (chave, valor) VALUES (?, ?)");
  for (const [k, v] of Object.entries(valores)) if (k in CONFIG_PADRAO && v !== undefined) up.run(k, v);
  carregarConfig();
}

// Copia os números da tabela para os objetos usados pelas regras de orçamento e ranking.
export function carregarConfig() {
  const c = obterConfig();
  const n = (k: ChaveConfig) => {
    const v = Number(c[k]);
    return Number.isFinite(v) ? v : Number(CONFIG_PADRAO[k]);
  };
  CONFIG_ORCAMENTO.margemPecaOficina = n("margem_peca_oficina");
  CONFIG_ORCAMENTO.taxaAppCliente = n("taxa_app_cliente");
  CONFIG_ORCAMENTO.taxaAppIndicacaoOficina = n("taxa_app_indicacao");
  CONFIG_ORCAMENTO.horasDiagnostico = n("horas_diagnostico");
  CONFIG_ORCAMENTO.toleranciaAtrasoDias = n("tolerancia_atraso_dias");
  PESOS_RANKING.avaliacao = n("peso_avaliacao");
  PESOS_RANKING.proximidade = n("peso_proximidade");
  PESOS_RANKING.tempoResposta = n("peso_tempo_resposta");
  PESOS_RANKING.aceitacao = n("peso_aceitacao");
  PESOS_RANKING.preco = n("peso_preco");
  PESOS_RANKING.penalidadeAtraso = n("penalidade_atraso");
}
