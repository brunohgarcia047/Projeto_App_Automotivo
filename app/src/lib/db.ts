// Camada de banco de dados isolada. Usa o SQLite embutido no Node.js
// (sem dependências externas). Se o projeto crescer, troca-se este
// arquivo por Postgres/Prisma sem mexer nas telas.
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { VERSAO_SCHEMA, apagarTudo, criarTabelas, semearDados, versaoAtual } from "./schema";

const CAMINHO = path.join(process.cwd(), "data", "app.db");

declare global {
  // eslint-disable-next-line no-var
  var __db: DatabaseSync | undefined;
}

export function db(): DatabaseSync {
  if (!globalThis.__db) {
    fs.mkdirSync(path.dirname(CAMINHO), { recursive: true });
    const conexao = new DatabaseSync(CAMINHO);
    conexao.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    if (versaoAtual(conexao) !== VERSAO_SCHEMA) {
      // Estrutura mudou: recria o banco do protótipo com os dados de exemplo.
      apagarTudo(conexao);
    }
    criarTabelas(conexao);
    semearDados(conexao);
    globalThis.__db = conexao;
  }
  return globalThis.__db;
}

export function agora(): string {
  return new Date().toISOString();
}
