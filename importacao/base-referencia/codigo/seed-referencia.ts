// Carga da base de referência a partir dos JSON exportados da planilha.
// Roda a cada início do app, mas só recarrega quando VERSAO_DADOS_REFERENCIA muda.
// Recarregar atualiza só o que veio da planilha (origem 'base'); preserva o que veio da IA,
// do Admin e dos ajustes aprovados vindos de OS.
import type { DatabaseSync } from "node:sqlite";
import modelos from "./referencia/modelos.json";
import padroes from "./referencia/padroes.json";
import defeitos from "./referencia/defeitos.json";
import fontes from "./referencia/fontes.json";

// Aumente este número sempre que trocar os arquivos da pasta referencia/.
export const VERSAO_DADOS_REFERENCIA = "2026-11-19";

interface ModeloJson {
  id: string;
  posicao_ranking: number;
  marca: string;
  modelo: string;
  geracao: string;
  ano_inicio: number | null;
  ano_fim: number | null;
  motor: string;
  revisao_km: number | null;
  revisao_meses: number | null;
  oleo_litros_num: number | null;
  campos: Record<string, { valor: string; confianca: string }>;
}

export function semearReferencia(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)");
  const atual = db.prepare("SELECT valor FROM meta WHERE chave = 'versao_referencia'").get() as { valor: string } | undefined;
  if (atual?.valor === VERSAO_DADOS_REFERENCIA) return;

  const agora = new Date().toISOString();
  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM ref_campos WHERE origem = 'base'");
    db.exec("DELETE FROM ref_padroes");
    db.exec("DELETE FROM ref_defeitos WHERE origem <> 'os'");
    db.exec("DELETE FROM ref_fontes");

    const insModelo = db.prepare(
      `INSERT INTO ref_modelos (id, posicao_ranking, marca, modelo, geracao, ano_inicio, ano_fim, motor, revisao_km, revisao_meses, oleo_litros, origem, status, atualizado_em)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'base','aprovado',?)
       ON CONFLICT(id) DO UPDATE SET posicao_ranking = excluded.posicao_ranking, marca = excluded.marca, modelo = excluded.modelo,
         geracao = excluded.geracao, ano_inicio = excluded.ano_inicio, ano_fim = excluded.ano_fim, motor = excluded.motor,
         revisao_km = excluded.revisao_km, revisao_meses = excluded.revisao_meses, oleo_litros = excluded.oleo_litros,
         atualizado_em = excluded.atualizado_em
       WHERE ref_modelos.origem = 'base'`
    );
    // INSERT OR IGNORE: um campo já ajustado por OS aprovada não é sobrescrito pela planilha.
    const insCampo = db.prepare(
      "INSERT OR IGNORE INTO ref_campos (modelo_id, campo, valor, confianca, origem, atualizado_em) VALUES (?,?,?,?,'base',?)"
    );
    for (const m of modelos as ModeloJson[]) {
      insModelo.run(m.id, m.posicao_ranking, m.marca, m.modelo, m.geracao, m.ano_inicio, m.ano_fim, m.motor, m.revisao_km, m.revisao_meses, m.oleo_litros_num, agora);
      for (const [campo, c] of Object.entries(m.campos)) insCampo.run(m.id, campo, c.valor, c.confianca, agora);
    }

    const insPadrao = db.prepare(
      "INSERT INTO ref_padroes (id, item, recomendacao, quem_recomenda, lembrete_app, ressalva, fonte) VALUES (?,?,?,?,?,?,?)"
    );
    for (const p of padroes) insPadrao.run(p.id, p.item, p.recomendacao, p.quem_recomenda ?? "", p.lembrete_app ?? "", p.ressalva ?? "", p.fonte ?? "");

    const insDefeito = db.prepare(
      `INSERT INTO ref_defeitos (posicao_ranking, marca, modelo, defeito, versoes, sintoma, verificar, gravidade, origem, origem_texto, fonte, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'aprovado')`
    );
    for (const d of defeitos)
      insDefeito.run(d.posicao_ranking, d.marca, d.modelo, d.defeito, d.versoes, d.sintoma, d.verificar, d.gravidade, d.origem, d.origem_texto, d.fonte);

    const insFonte = db.prepare("INSERT INTO ref_fontes (titulo, url) VALUES (?,?)");
    for (const f of fontes) insFonte.run(f.titulo, f.url);

    db.prepare("INSERT OR REPLACE INTO meta (chave, valor) VALUES ('versao_referencia', ?)").run(VERSAO_DADOS_REFERENCIA);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
