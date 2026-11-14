// Tabelas do Módulo de Frotas (um único módulo; o tipo de empresa liga ou desliga funções).
export const TABELAS_FROTA = `
  CREATE TABLE IF NOT EXISTS frotistas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL,
    documento TEXT NOT NULL DEFAULT '',
    cidade TEXT NOT NULL DEFAULT '',
    plano TEXT NOT NULL DEFAULT 'mensalidade',
    mensalidade REAL NOT NULL DEFAULT 0,
    condicao TEXT NOT NULL DEFAULT '',
    modulos_extra TEXT NOT NULL DEFAULT '{}',
    ativo INTEGER NOT NULL DEFAULT 1,
    oficina_id INTEGER,
    prazo_liberacao_dias INTEGER NOT NULL DEFAULT 0,
    contato_mecanico TEXT NOT NULL DEFAULT '',
    limite_km_mensal INTEGER NOT NULL DEFAULT 7000,
    custo_km_excedente REAL NOT NULL DEFAULT 0.8,
    comissao_pct REAL NOT NULL DEFAULT 0.1,
    taxa_fixa REAL NOT NULL DEFAULT 0,
    taxa_fixa_periodo TEXT NOT NULL DEFAULT 'mensal',
    alerta_km_1 INTEGER NOT NULL DEFAULT 5000,
    alerta_km_2 INTEGER NOT NULL DEFAULT 6500,
    intervalo_oleo_km INTEGER NOT NULL DEFAULT 10000,
    gasto_excessivo_pct REAL NOT NULL DEFAULT 0.5,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS usuarios_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    nome TEXT NOT NULL,
    cpf TEXT NOT NULL DEFAULT '',
    papel TEXT NOT NULL,
    ativo INTEGER NOT NULL DEFAULT 1,
    convite TEXT NOT NULL DEFAULT '',
    senha_hash TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS proprietarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    nome TEXT NOT NULL,
    cpf TEXT NOT NULL DEFAULT '',
    telefone TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS veiculos_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    proprietario_id INTEGER,
    placa TEXT NOT NULL,
    marca TEXT NOT NULL DEFAULT '',
    modelo TEXT NOT NULL,
    ano INTEGER NOT NULL DEFAULT 0,
    renavam TEXT NOT NULL DEFAULT '',
    km_atual INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'disponivel',
    status_motivo TEXT NOT NULL DEFAULT '',
    valor_semanal REAL NOT NULL DEFAULT 0,
    qr_codigo TEXT NOT NULL DEFAULT '',
    km_ultimo_oleo INTEGER NOT NULL DEFAULT 0,
    data_ultimo_oleo TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS eventos_status (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    de TEXT NOT NULL DEFAULT '',
    para TEXT NOT NULL,
    motivo TEXT NOT NULL DEFAULT '',
    responsavel TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS km_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    km INTEGER NOT NULL,
    origem TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS vinculos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    tipo TEXT NOT NULL,
    pessoa_tipo TEXT NOT NULL,
    pessoa_id INTEGER NOT NULL,
    pessoa_nome TEXT NOT NULL DEFAULT '',
    inicio TEXT NOT NULL,
    fim TEXT,
    contrato_id INTEGER,
    tarefa_id INTEGER,
    confirmado INTEGER NOT NULL DEFAULT 0,
    criado_por TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS vistorias_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    vinculo_id INTEGER,
    tipo TEXT NOT NULL,
    autor TEXT NOT NULL DEFAULT '',
    checklist TEXT NOT NULL DEFAULT '{}',
    km INTEGER NOT NULL DEFAULT 0,
    observacoes TEXT NOT NULL DEFAULT '',
    confirmado_usuario INTEGER NOT NULL DEFAULT 0,
    fotos INTEGER NOT NULL DEFAULT 0,
    video INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS contestacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vistoria_id INTEGER NOT NULL REFERENCES vistorias_frota(id),
    ponto TEXT NOT NULL,
    justificativa TEXT NOT NULL DEFAULT '',
    foto INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'aberta',
    decisao TEXT NOT NULL DEFAULT '',
    decidido_por TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS documentos_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    dono_tipo TEXT NOT NULL,
    dono_id INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    nome_arquivo TEXT NOT NULL DEFAULT '',
    dados TEXT NOT NULL DEFAULT '{}',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tarefas_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    tipo TEXT NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    prazo TEXT NOT NULL DEFAULT '',
    espera INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pendente',
    origem TEXT NOT NULL DEFAULT '',
    solicitante TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL,
    iniciado_em TEXT,
    concluido_em TEXT,
    foto_conclusao INTEGER NOT NULL DEFAULT 0,
    parceiro_id INTEGER,
    mecanico_id INTEGER,
    orc_pecas REAL NOT NULL DEFAULT 0,
    orc_mao_obra REAL NOT NULL DEFAULT 0,
    aprov_status TEXT NOT NULL DEFAULT 'nenhum',
    quem_paga TEXT NOT NULL DEFAULT '',
    desconta_proprietario INTEGER NOT NULL DEFAULT 0,
    valor_motorista REAL NOT NULL DEFAULT 0,
    motorista_pagou INTEGER NOT NULL DEFAULT 0,
    custo_mao_obra REAL NOT NULL DEFAULT 0,
    custo_pecas REAL NOT NULL DEFAULT 0,
    diagnostico TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    grave INTEGER NOT NULL DEFAULT 0,
    km_conclusao INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS pecas_tarefa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id INTEGER NOT NULL REFERENCES tarefas_frota(id),
    estoque_id INTEGER,
    descricao TEXT NOT NULL,
    quantidade REAL NOT NULL DEFAULT 1,
    custo REAL NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS parceiros_frota (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    prestador_id INTEGER,
    nome_convite TEXT NOT NULL DEFAULT '',
    contato_convite TEXT NOT NULL DEFAULT '',
    categoria TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'vinculado',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS solicitacoes_locacao (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    veiculo_id INTEGER,
    tipo TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendente',
    documentos TEXT NOT NULL DEFAULT '',
    motivo TEXT NOT NULL DEFAULT '',
    codigo TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL,
    decidido_em TEXT
  );
  CREATE TABLE IF NOT EXISTS convites_cliente (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    codigo TEXT NOT NULL,
    nome TEXT NOT NULL DEFAULT '',
    cpf TEXT NOT NULL DEFAULT '',
    veiculo_id INTEGER,
    usado INTEGER NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS contratos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    pdf_nome TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'aguardando_pdf',
    inicio TEXT NOT NULL,
    fim TEXT,
    valor_semanal REAL NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pagamentos_semanais (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contrato_id INTEGER NOT NULL REFERENCES contratos(id),
    semana TEXT NOT NULL,
    valor REAL NOT NULL,
    vencimento TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'vermelho',
    comprovante TEXT NOT NULL DEFAULT '',
    motivo_recusa TEXT NOT NULL DEFAULT '',
    conferido_por TEXT NOT NULL DEFAULT '',
    conferido_em TEXT
  );
  CREATE TABLE IF NOT EXISTS entradas_veiculo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos_frota(id),
    dados TEXT NOT NULL DEFAULT '{}',
    resultado TEXT NOT NULL DEFAULT 'ok',
    inconsistencias TEXT NOT NULL DEFAULT '[]',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS policiais (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    nome TEXT NOT NULL,
    registro TEXT NOT NULL,
    cpf TEXT NOT NULL DEFAULT '',
    ativo INTEGER NOT NULL DEFAULT 1,
    convite TEXT NOT NULL DEFAULT '',
    senha_hash TEXT NOT NULL DEFAULT '',
    ativado_em TEXT,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS plano_manutencao (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frotista_id INTEGER NOT NULL REFERENCES frotistas(id),
    item TEXT NOT NULL,
    intervalo_km INTEGER NOT NULL,
    custo_estimado REAL NOT NULL DEFAULT 0
  );
`;
