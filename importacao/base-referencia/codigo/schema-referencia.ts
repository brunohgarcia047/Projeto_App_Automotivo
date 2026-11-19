// Tabelas da base de referência de veículos (manutenção preventiva, padrões gerais e defeitos crônicos).
// Usada por todas as abas: cliente, prestador, frota, compra e venda e Admin.
// Os dados vêm da planilha Manutencao_preventiva_Top100_Blumenau.xlsx, exportada para src/lib/referencia/*.json.
// Regra de ouro: nenhum valor aparece sem a origem (confianca) ao lado.

export const TABELAS_REFERENCIA = `
  CREATE TABLE IF NOT EXISTS ref_modelos (
    id TEXT PRIMARY KEY,
    posicao_ranking INTEGER,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    geracao TEXT NOT NULL DEFAULT '',
    ano_inicio INTEGER,
    ano_fim INTEGER,
    motor TEXT NOT NULL DEFAULT '',
    revisao_km INTEGER,
    revisao_meses INTEGER,
    oleo_litros REAL,
    origem TEXT NOT NULL DEFAULT 'base',        -- base | ia | admin
    status TEXT NOT NULL DEFAULT 'aprovado',    -- aprovado | em_analise | recusado
    atualizado_em TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ix_ref_modelos_nome ON ref_modelos (marca, modelo);

  CREATE TABLE IF NOT EXISTS ref_campos (
    modelo_id TEXT NOT NULL REFERENCES ref_modelos(id),
    campo TEXT NOT NULL,
    valor TEXT NOT NULL,
    confianca TEXT NOT NULL,                    -- manual | tecnica | mercado | oficina | confirmar | ia | sem_tag
    origem TEXT NOT NULL DEFAULT 'base',        -- base | ia | ajuste_os
    atualizado_em TEXT NOT NULL,
    PRIMARY KEY (modelo_id, campo)
  );

  CREATE TABLE IF NOT EXISTS ref_padroes (
    id TEXT PRIMARY KEY,
    item TEXT NOT NULL,
    recomendacao TEXT NOT NULL,
    quem_recomenda TEXT NOT NULL DEFAULT '',
    lembrete_app TEXT NOT NULL DEFAULT '',
    ressalva TEXT NOT NULL DEFAULT '',
    fonte TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS ref_defeitos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    posicao_ranking INTEGER,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    defeito TEXT NOT NULL,
    versoes TEXT NOT NULL DEFAULT '',
    sintoma TEXT NOT NULL DEFAULT '',
    verificar TEXT NOT NULL DEFAULT '',
    gravidade TEXT NOT NULL,                    -- alta | media | baixa
    origem TEXT NOT NULL,                       -- donos | mecanicos | compilacao_ia | montadora | mesma_mecanica | os
    origem_texto TEXT NOT NULL DEFAULT '',
    fonte TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'aprovado'     -- aprovado | em_analise | recusado
  );
  CREATE INDEX IF NOT EXISTS ix_ref_defeitos_nome ON ref_defeitos (marca, modelo);

  -- Correções vindas de OS (mecânico ou cliente). Só mudam a base depois da aprovação do Admin.
  CREATE TABLE IF NOT EXISTS ref_sugestoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modelo_id TEXT NOT NULL REFERENCES ref_modelos(id),
    campo TEXT NOT NULL,
    valor_atual TEXT NOT NULL DEFAULT '',
    valor_sugerido TEXT NOT NULL,
    motivo TEXT NOT NULL DEFAULT '',
    prova TEXT NOT NULL DEFAULT '',             -- foto do manual, etiqueta, nota (caminho ou descrição)
    os_id INTEGER,
    autor_tipo TEXT NOT NULL,                   -- prestador | cliente
    autor_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente',    -- pendente | aprovada | recusada
    criado_em TEXT NOT NULL,
    decidido_em TEXT
  );

  CREATE TABLE IF NOT EXISTS ref_fontes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    url TEXT NOT NULL
  );
`;

// Coluna nova em veiculos (aditiva): qual linha da base corresponde ao carro do cliente.
export const COLUNAS_REFERENCIA = [
  "ALTER TABLE veiculos ADD COLUMN ref_modelo_id TEXT",
];
