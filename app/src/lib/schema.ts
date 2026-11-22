// Criação das tabelas e dados de exemplo (seed) para testar o protótipo.
// VERSAO_SCHEMA: quando a estrutura muda, o banco local é recriado do zero
// com os dados de exemplo (é um protótipo; nada aqui é dado real).
import type { DatabaseSync } from "node:sqlite";
import { CONFIG_PADRAO } from "./config";
import { TABELAS_FROTA } from "./schema-frota";
import { COLUNAS_REFERENCIA, TABELAS_REFERENCIA } from "./schema-referencia";
import { semearFrota } from "./seed-frota";

export const VERSAO_SCHEMA = 5;

export function versaoAtual(db: DatabaseSync): number {
  db.exec("CREATE TABLE IF NOT EXISTS meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)");
  const r = db.prepare("SELECT valor FROM meta WHERE chave = 'versao'").get() as { valor: string } | undefined;
  return r ? Number(r.valor) : 0;
}

export function apagarTudo(db: DatabaseSync) {
  const tabelas = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  db.exec("PRAGMA foreign_keys = OFF;");
  for (const t of tabelas) db.exec(`DROP TABLE IF EXISTS "${t.name}"`);
  db.exec("PRAGMA foreign_keys = ON;");
}

export function criarTabelas(db: DatabaseSync) {
  // o SAC virou conversa com várias mensagens: a tabela antiga (sem "token") só tinha testes e é recriada
  const colunasSac = db.prepare("PRAGMA table_info(sac_mensagens)").all() as { name: string }[];
  if (colunasSac.length && !colunasSac.some((c) => c.name === "token")) db.exec("DROP TABLE sac_mensagens");
  db.exec(`
  CREATE TABLE IF NOT EXISTS meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sac_mensagens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    perfil TEXT NOT NULL DEFAULT 'visitante',
    usuario_id INTEGER,
    nome TEXT NOT NULL,
    contato TEXT NOT NULL DEFAULT '',
    categoria TEXT NOT NULL DEFAULT 'duvida',
    mensagem TEXT NOT NULL,
    pagina TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'nova',
    token TEXT NOT NULL DEFAULT '',
    nao_lida INTEGER NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS sac_trocas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sac_id INTEGER NOT NULL REFERENCES sac_mensagens(id) ON DELETE CASCADE,
    autor TEXT NOT NULL CHECK (autor IN ('cliente','admin')),
    texto TEXT NOT NULL,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    documento TEXT NOT NULL DEFAULT '',
    cidade TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    lat_trabalho REAL NOT NULL DEFAULT 0,
    lng_trabalho REAL NOT NULL DEFAULT 0,
    premium INTEGER NOT NULL DEFAULT 0,
    codigo_indicacao TEXT NOT NULL DEFAULT '',
    indicado_por INTEGER,
    senha_hash TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS veiculos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    placa TEXT NOT NULL,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    ano INTEGER NOT NULL,
    porte TEXT NOT NULL DEFAULT 'hatch',
    km_atual INTEGER NOT NULL DEFAULT 0,
    documento_conferido INTEGER NOT NULL DEFAULT 0,
    certificado INTEGER NOT NULL DEFAULT 0,
    veiculo_frota_id INTEGER,
    encerrado INTEGER NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS registros_km (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    km INTEGER NOT NULL,
    origem TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS vistorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    tipo TEXT NOT NULL,
    os_id INTEGER,
    autor TEXT NOT NULL DEFAULT 'cliente',
    checklist TEXT NOT NULL DEFAULT '{}',
    observacoes TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS prestadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    cidade TEXT NOT NULL DEFAULT '',
    telefone TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    valor_hora REAL NOT NULL DEFAULT 0,
    patrocinado INTEGER NOT NULL DEFAULT 0,
    novo INTEGER NOT NULL DEFAULT 0,
    descricao TEXT NOT NULL DEFAULT '',
    especialidades TEXT NOT NULL DEFAULT '[]',
    tempo_resposta_min INTEGER NOT NULL DEFAULT 30,
    agenda_aberta INTEGER NOT NULL DEFAULT 1,
    frotista_id INTEGER,
    documento TEXT NOT NULL DEFAULT '',
    admin_nome TEXT NOT NULL DEFAULT '',
    admin_senha_hash TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS servicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria TEXT NOT NULL,
    nome TEXT NOT NULL,
    tempo_padrao_h REAL NOT NULL,
    descricao_padrao TEXT NOT NULL DEFAULT '',
    intervalo_km INTEGER,
    intervalo_meses INTEGER,
    nivel TEXT,
    preco_fixo REAL NOT NULL DEFAULT 0,
    palavras TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS servico_pecas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    servico_id INTEGER NOT NULL REFERENCES servicos(id),
    familia TEXT NOT NULL,
    quantidade REAL NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS pecas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    autopeca_id INTEGER NOT NULL REFERENCES prestadores(id),
    familia TEXT NOT NULL,
    linha TEXT NOT NULL,
    marca TEXT NOT NULL DEFAULT '',
    codigo TEXT NOT NULL DEFAULT '',
    preco REAL NOT NULL,
    garantia_meses INTEGER NOT NULL DEFAULT 3,
    estoque INTEGER NOT NULL DEFAULT 0,
    seguranca INTEGER NOT NULL DEFAULT 0,
    prazo_dias INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS ordens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    servico_id INTEGER REFERENCES servicos(id),
    funcionario_id INTEGER,
    tipo TEXT NOT NULL,
    status TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    data_agendada TEXT NOT NULL DEFAULT '',
    origem TEXT NOT NULL DEFAULT 'app',
    linha_peca TEXT NOT NULL DEFAULT 'primeira',
    motivo_recusa TEXT,
    observacao_prestador TEXT NOT NULL DEFAULT '',
    pagamento TEXT NOT NULL DEFAULT 'nenhum',
    entrada_em TEXT,
    prazo_entrega TEXT NOT NULL DEFAULT '',
    cronometro_inicio TEXT,
    cronometro_fim TEXT,
    saida_status TEXT NOT NULL DEFAULT 'pendente',
    desconto REAL NOT NULL DEFAULT 0,
    promocao_id INTEGER,
    os_original_id INTEGER,
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL,
    confirmado_em TEXT
  );
  CREATE TABLE IF NOT EXISTS itens_orcamento (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    os_id INTEGER NOT NULL REFERENCES ordens(id),
    tipo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    grupo TEXT NOT NULL DEFAULT 'defeito',
    quantidade REAL NOT NULL DEFAULT 1,
    valor_unit REAL NOT NULL DEFAULT 0,
    horas REAL NOT NULL DEFAULT 0,
    explicacao_padrao TEXT NOT NULL DEFAULT '',
    explicacao_mecanico TEXT NOT NULL DEFAULT '',
    peca_id INTEGER REFERENCES pecas(id),
    familia TEXT NOT NULL DEFAULT '',
    linha TEXT,
    garantia_meses INTEGER NOT NULL DEFAULT 0,
    seguranca INTEGER NOT NULL DEFAULT 0,
    encomendada INTEGER NOT NULL DEFAULT 0,
    retificacao INTEGER NOT NULL DEFAULT 0,
    justificativa TEXT NOT NULL DEFAULT '',
    prova TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS avaliacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    os_id INTEGER NOT NULL REFERENCES ordens(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    nota INTEGER NOT NULL,
    nota_atendimento INTEGER NOT NULL DEFAULT 0,
    nota_preco INTEGER NOT NULL DEFAULT 0,
    nota_prazo INTEGER NOT NULL DEFAULT 0,
    nota_qualidade INTEGER NOT NULL DEFAULT 0,
    comentario TEXT NOT NULL DEFAULT '',
    resposta_prestador TEXT NOT NULL DEFAULT '',
    contestada INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS chamadas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    descricao TEXT NOT NULL DEFAULT '',
    fotos_externas INTEGER NOT NULL DEFAULT 0,
    fotos_internas INTEGER NOT NULL DEFAULT 0,
    video INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'aberta',
    os_id INTEGER,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS propostas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chamada_id INTEGER NOT NULL REFERENCES chamadas(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    valor_min REAL NOT NULL,
    valor_max REAL NOT NULL,
    prazo_dias INTEGER NOT NULL DEFAULT 1,
    observacao TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS categorias_personalizadas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    nome TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    regulada INTEGER NOT NULL DEFAULT 0,
    licenca_informada INTEGER NOT NULL DEFAULT 0,
    atende_domicilio INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'em_analise',
    resposta_admin TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL,
    atualizado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS servicos_personalizados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria_id INTEGER NOT NULL REFERENCES categorias_personalizadas(id),
    nome TEXT NOT NULL,
    tipo_preco TEXT NOT NULL DEFAULT 'fixo',
    preco REAL NOT NULL DEFAULT 0,
    incluido TEXT NOT NULL DEFAULT '',
    tempo_medio_h REAL NOT NULL DEFAULT 1,
    area_atendimento TEXT NOT NULL DEFAULT '',
    garantia TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS favoritos (
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    criado_em TEXT NOT NULL,
    PRIMARY KEY (cliente_id, prestador_id)
  );
  CREATE TABLE IF NOT EXISTS funcionarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    nome TEXT NOT NULL,
    cpf TEXT NOT NULL DEFAULT '',
    celular TEXT NOT NULL DEFAULT '',
    funcao TEXT NOT NULL DEFAULT '',
    ativo INTEGER NOT NULL DEFAULT 1,
    pode_aprovar_retificacao INTEGER NOT NULL DEFAULT 0,
    pode_vistoriar INTEGER NOT NULL DEFAULT 1,
    pode_financeiro INTEGER NOT NULL DEFAULT 0,
    codigo_convite TEXT NOT NULL DEFAULT '',
    senha_hash TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS estoque (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    nome TEXT NOT NULL,
    codigo TEXT NOT NULL DEFAULT '',
    marca TEXT NOT NULL DEFAULT '',
    linha TEXT,
    quantidade REAL NOT NULL DEFAULT 0,
    unidade TEXT NOT NULL DEFAULT 'un',
    custo REAL NOT NULL DEFAULT 0,
    preco_venda REAL NOT NULL DEFAULT 0,
    minimo REAL NOT NULL DEFAULT 0,
    familia TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS movimentos_estoque (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES estoque(id),
    tipo TEXT NOT NULL,
    quantidade REAL NOT NULL,
    os_id INTEGER,
    motivo TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS contas_pagar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    descricao TEXT NOT NULL,
    valor REAL NOT NULL,
    vencimento TEXT NOT NULL,
    pago INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS pedidos_compra (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    peca_id INTEGER NOT NULL REFERENCES pecas(id),
    quantidade REAL NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pedido',
    os_id INTEGER,
    veiculo_frota_id INTEGER,
    tarefa_id INTEGER,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS campanhas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    tipo TEXT NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    servico_id INTEGER,
    preco_normal REAL NOT NULL DEFAULT 0,
    preco_promocional REAL NOT NULL DEFAULT 0,
    lote INTEGER NOT NULL DEFAULT 0,
    vendidos INTEGER NOT NULL DEFAULT 0,
    horas_exclusivas_premium REAL NOT NULL DEFAULT 4,
    status TEXT NOT NULL DEFAULT 'pendente',
    orcamento_diario REAL NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL,
    aprovado_em TEXT
  );
  CREATE TABLE IF NOT EXISTS disputas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    os_id INTEGER NOT NULL REFERENCES ordens(id),
    tipo TEXT NOT NULL,
    aberta_por TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'aberta',
    decisao TEXT NOT NULL DEFAULT '',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS postos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    gasolina REAL NOT NULL DEFAULT 0,
    etanol REAL NOT NULL DEFAULT 0,
    diesel REAL NOT NULL DEFAULT 0,
    recarga_eletrica INTEGER NOT NULL DEFAULT 0,
    atualizado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS laudos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    tipo TEXT NOT NULL,
    resultado TEXT NOT NULL DEFAULT 'pendente',
    checklist TEXT NOT NULL DEFAULT '{}',
    observacoes TEXT NOT NULL DEFAULT '',
    solicitante_id INTEGER NOT NULL,
    data_agendada TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS anuncios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    vendedor_id INTEGER NOT NULL REFERENCES clientes(id),
    preco REAL NOT NULL,
    classificacao TEXT NOT NULL,
    defeitos TEXT NOT NULL DEFAULT '[]',
    descricao TEXT NOT NULL DEFAULT '',
    fotos_padrao INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ativo',
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mensagens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    anuncio_id INTEGER NOT NULL REFERENCES anuncios(id),
    de_cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    texto TEXT NOT NULL DEFAULT '',
    proposta_valor REAL NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );
  `);
  // Coluna nova (aditiva, não apaga dados): para quem a mensagem foi enviada (0 = mensagem antiga, visível só ao vendedor e a quem escreveu).
  try { db.exec("ALTER TABLE mensagens ADD COLUMN para_cliente_id INTEGER NOT NULL DEFAULT 0"); } catch { /* já existe */ }
  db.exec(TABELAS_FROTA);
  db.exec(TABELAS_REFERENCIA);
  for (const sql of COLUNAS_REFERENCIA) { try { db.exec(sql); } catch { /* coluna já existe */ } }
  db.prepare("INSERT OR REPLACE INTO meta (chave, valor) VALUES ('versao', ?)").run(String(VERSAO_SCHEMA));
  const insCfg = db.prepare("INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)");
  for (const [k, v] of Object.entries(CONFIG_PADRAO)) insCfg.run(k, v);
}

export function semearDados(db: DatabaseSync) {
  const total = db.prepare("SELECT COUNT(*) AS n FROM prestadores").get() as { n: number };
  if (total.n > 0) return;

  const agora = new Date().toISOString();

  // Centro de referência: Florianópolis (coordenadas aproximadas). Casa e trabalho.
  const insCliente = db.prepare(
    "INSERT INTO clientes (nome, telefone, email, documento, cidade, lat, lng, lat_trabalho, lng_trabalho, premium, codigo_indicacao, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
  );
  insCliente.run("Ana Souza", "(48) 99999-1111", "ana@exemplo.com", "123.456.789-00", "Florianópolis", -27.5954, -48.548, -27.6, -48.52, 0, "ANA2026", agora);
  insCliente.run("Carlos Lima", "(48) 98888-2222", "carlos@exemplo.com", "987.654.321-00", "São José", -27.6136, -48.6366, -27.595, -48.55, 1, "CARLOS26", agora);
  insCliente.run("Garagem Ilha Motors", "(48) 3333-4444", "contato@ilhamotors.com", "12.345.678/0001-90", "Florianópolis", -27.58, -48.53, -27.58, -48.53, 0, "ILHAMOT", agora);

  const insVeiculo = db.prepare(
    "INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, porte, km_atual, documento_conferido, certificado, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?)"
  );
  insVeiculo.run(1, "ABC1D23", "Volkswagen", "Gol 1.6", 2018, "hatch", 68500, 1, 0, agora);
  insVeiculo.run(1, "XYZ9H87", "Honda", "Civic 2.0", 2021, "sedan", 32100, 1, 1, agora);
  insVeiculo.run(2, "KLM4P56", "Fiat", "Strada 1.4", 2016, "picape", 121000, 0, 0, agora);
  insVeiculo.run(3, "GAR0A01", "Toyota", "Corolla XEi 2.0", 2020, "sedan", 45000, 1, 0, agora);
  insVeiculo.run(3, "GAR0B02", "Jeep", "Renegade 1.8", 2019, "suv", 62000, 1, 0, agora);

  const insKm = db.prepare("INSERT INTO registros_km (veiculo_id, km, origem, data) VALUES (?,?,?,?)");
  insKm.run(1, 65000, "vistoria", "2026-09-01T10:00:00.000Z");
  insKm.run(1, 67200, "cliente_foto", "2026-10-10T10:00:00.000Z");
  insKm.run(1, 68500, "cliente_foto", "2026-11-03T10:00:00.000Z");
  insKm.run(2, 32100, "vistoria", "2026-11-01T10:00:00.000Z");
  insKm.run(3, 121000, "cliente_foto", "2026-11-05T10:00:00.000Z");

  const insPrest = db.prepare(
    `INSERT INTO prestadores (nome, categoria, cidade, telefone, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta_min, agenda_aberta, criado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  // [nome, categoria, cidade, telefone, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta, agenda_aberta]
  const prestadores: [string, string, string, string, number, number, number, number, number, string, string[], number, number][] = [
    ["Oficina do Zé", "oficina", "Florianópolis", "(48) 3222-1001", -27.59, -48.55, 120, 0, 0, "Mecânica geral, revisões e freios. 15 anos de experiência. Multimarcas.", ["Volkswagen", "Fiat", "Chevrolet", "Freios", "Suspensão", "Motor", "Atendimento móvel"], 12, 1],
    ["AutoCenter Trindade", "oficina", "Florianópolis", "(48) 3222-1002", -27.6, -48.52, 150, 1, 0, "Centro automotivo completo com scanner e alinhamento.", ["Honda", "Toyota", "Hyundai", "Injeção eletrônica", "Freios", "Motor"], 8, 1],
    ["Mecânica Nova Era", "oficina", "São José", "(48) 3222-1003", -27.61, -48.63, 95, 0, 1, "Oficina nova, preço justo e atendimento rápido.", ["Fiat", "Volkswagen", "Renault", "Suspensão", "Freios"], 20, 1],
    ["Garagem Premium", "oficina", "Florianópolis", "(48) 3222-1004", -27.58, -48.53, 190, 0, 0, "Especializada em importados, linha premium e câmbio automático.", ["Honda", "Toyota", "BMW", "Mercedes", "Câmbio automático", "Injeção eletrônica"], 25, 0],
    ["Lava Rápido Brilho", "lavacao", "Florianópolis", "(48) 3222-1005", -27.597, -48.545, 60, 0, 0, "Lavagem simples, completa e polimento.", ["Lavagem", "Polimento", "Higienização"], 15, 1],
    ["Estética Automotiva Shine", "lavacao", "São José", "(48) 3222-1006", -27.615, -48.64, 90, 1, 0, "Estética completa, vitrificação e PPF.", ["Vitrificação", "Polimento", "Higienização", "PPF"], 10, 1],
    ["Guincho 24h Ilha", "guincho", "Florianópolis", "(48) 99999-2407", -27.6, -48.55, 0, 0, 0, "Atendimento 24 horas na Grande Florianópolis. Guincho, pane seca e troca de pneu.", ["Plataforma", "Leve", "Utilitário", "Pane seca", "Pneu"], 5, 1],
    ["Pneus & Cia", "pneus", "Florianópolis", "(48) 3222-1008", -27.592, -48.56, 80, 0, 0, "Venda e instalação de pneus, alinhamento e balanceamento. Encaixe sem agendamento.", ["Pneus", "Alinhamento", "Balanceamento"], 18, 1],
    ["Elétrica do Paulo", "eletrica", "São José", "(48) 3222-1009", -27.62, -48.63, 110, 0, 0, "Auto elétrica, baterias, alternadores e instalação de acessórios. Socorro de bateria no local.", ["Bateria", "Alternador", "Chicote", "Iluminação", "Alarme", "Vidro elétrico"], 22, 1],
    ["Som & Film Center", "som_insulfilm", "Florianópolis", "(48) 3222-1010", -27.588, -48.54, 100, 0, 0, "Som automotivo, alarmes e insulfilm. Especialidades: som e insulfilm.", ["Insulfilm", "Som", "Alarme", "Multimídia"], 30, 1],
    ["Insulfilm Express", "som_insulfilm", "São José", "(48) 3222-1011", -27.612, -48.625, 80, 0, 1, "Só insulfilm. Películas com garantia e aplicação no mesmo dia.", ["Insulfilm"], 15, 1],
    ["Lataria Mestre", "lataria", "Florianópolis", "(48) 3222-1012", -27.593, -48.552, 130, 0, 0, "Funilaria e pintura. Pequenos reparos a grandes colisões, cabine de pintura.", ["Pintura", "Funilaria", "Polimento técnico", "Martelinho"], 20, 1],
    ["Pintura & Cia", "lataria", "São José", "(48) 3222-1013", -27.618, -48.635, 110, 0, 0, "Pintura automotiva e pequenos reparos com preço tabelado.", ["Pintura", "Micropintura", "Polimento"], 25, 1],
    ["Funilaria Rápida Norte", "lataria", "Florianópolis", "(48) 3222-1014", -27.57, -48.52, 100, 0, 1, "Funilaria rápida, lanternas e para-choques.", ["Funilaria", "Para-choque", "Lanterna"], 10, 1],
    ["AutoPeças Central", "autopeca", "Florianópolis", "(48) 3222-1015", -27.595, -48.55, 0, 0, 0, "Autopeça parceira: catálogo com peças originais, primeira linha e econômicas. Preços distintos para CNPJ e CPF.", ["Peças", "Óleo", "Filtros", "Freios"], 10, 1],
    ["Clima Car Ar-Condicionado", "ar_condicionado", "Florianópolis", "(48) 3222-1016", -27.596, -48.542, 110, 0, 0, "Higienização, carga de gás e reparo de ar-condicionado automotivo. Também atende oficinas parceiras.", ["Higienização", "Carga de gás", "Compressor", "Filtro de cabine"], 15, 1],
    ["Posto Beira-Mar", "posto", "Florianópolis", "(48) 3222-1017", -27.59, -48.545, 0, 1, 0, "Posto com conveniência, calibragem grátis e ponto de recarga elétrica.", ["Gasolina", "Etanol", "Diesel", "Recarga elétrica"], 5, 1],
    ["Posto Trevo São José", "posto", "São José", "(48) 3222-1018", -27.612, -48.63, 0, 0, 0, "Posto de bandeira branca, preço competitivo.", ["Gasolina", "Etanol", "Diesel"], 5, 1],
    ["Eletroposto Continente", "posto", "São José", "(48) 3222-1019", -27.6, -48.6, 0, 0, 1, "Recarga rápida para elétricos, 4 vagas.", ["Recarga elétrica"], 5, 1],
    ["Despachante Rápido Floripa", "despachante", "Florianópolis", "(48) 3222-1020", -27.594, -48.55, 0, 0, 0, "Transferência, licenciamento, segunda via e intenção de venda. Tabela de preços fixa.", ["Transferência", "Licenciamento", "Intenção de venda", "Segunda via"], 30, 1],
    ["Vistoria Certa", "vistoria", "Florianópolis", "(48) 3222-1021", -27.598, -48.552, 0, 0, 0, "Empresa de vistoria parceira: cautelar, condicionada e de transferência, laudo na hora.", ["Cautelar", "Condicionada", "Transferência"], 20, 1],
  ];
  for (const p of prestadores) {
    insPrest.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], JSON.stringify(p[10]), p[11], p[12], agora);
  }
  const AUTOPECA_ID = 15;

  const insServ = db.prepare(
    "INSERT INTO servicos (categoria, nome, tempo_padrao_h, descricao_padrao, intervalo_km, intervalo_meses, nivel, preco_fixo, palavras) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  // [categoria, nome, horas, descricao, intervalo_km, intervalo_meses, nivel, preco_fixo, palavras, familias de peças]
  const servicos: [string, string, number, string, number | null, number | null, string | null, number, string, [string, number][]][] = [
    ["oficina", "Troca de óleo e filtro", 0.5, "O óleo lubrifica o motor e reduz o desgaste. O filtro retém impurezas.", 10000, 12, "catalogo", 0, "oleo troca lubrificante filtro", [["Óleo 5W30 (litro)", 4], ["Filtro de óleo", 1]]],
    ["oficina", "Troca de pastilhas de freio", 1.0, "As pastilhas pressionam o disco para frear o carro. Gastas, aumentam a distância de frenagem.", 30000, null, "catalogo", 0, "freio pastilha frear barulho freiando", [["Jogo de pastilhas dianteiras", 1]]],
    ["oficina", "Troca de correia dentada", 2.5, "A correia sincroniza o motor. Se arrebentar, causa danos graves.", 60000, 48, "catalogo", 0, "correia dentada motor", [["Kit correia dentada", 1]]],
    ["oficina", "Revisão completa", 3.0, "Checagem geral: fluidos, freios, suspensão, filtros e luzes.", 10000, 12, "catalogo", 0, "revisao geral completa", [["Óleo 5W30 (litro)", 4], ["Filtro de óleo", 1], ["Filtro de ar", 1]]],
    ["oficina", "Diagnóstico com scanner", 1.0, "Leitura dos códigos de erro da central eletrônica.", null, null, "catalogo", 0, "scanner luz injecao painel diagnostico", []],
    ["oficina", "Troca de amortecedores dianteiros", 2.0, "Os amortecedores controlam a oscilação da suspensão e a estabilidade.", 60000, null, "catalogo", 0, "amortecedor suspensao barulho buraco", [["Amortecedor dianteiro", 2]]],
    ["lavacao", "Lavagem completa", 1.0, "Lavagem externa e limpeza interna.", null, 1, "catalogo", 0, "lavar lavagem limpeza", []],
    ["lavacao", "Polimento", 3.0, "Remove riscos leves e recupera o brilho da pintura.", null, 12, "catalogo", 0, "polimento brilho risco", []],
    ["lavacao", "Higienização interna", 2.0, "Limpeza profunda de bancos, carpete e ar-condicionado.", null, 6, "catalogo", 0, "higienizacao bancos cheiro", []],
    ["guincho", "Reboque", 1.0, "Transporte do veículo em plataforma.", null, null, "catalogo", 0, "guincho reboque", []],
    ["pneus", "Alinhamento e balanceamento", 1.0, "Ajusta a geometria e equilibra as rodas. Evita desgaste irregular.", 10000, 6, "catalogo", 0, "alinhamento balanceamento volante tremendo puxando", []],
    ["pneus", "Troca de pneus (4)", 1.5, "Pneus com sulco abaixo de 1,6 mm são ilegais e perigosos.", 40000, null, "catalogo", 0, "pneu pneus trocar careca", [["Pneu 185/65 R15", 4]]],
    ["eletrica", "Troca de bateria", 0.5, "A bateria alimenta a partida e os sistemas elétricos.", null, 36, "catalogo", 0, "bateria arriou nao liga partida", [["Bateria 60Ah", 1]]],
    ["eletrica", "Instalação de vidro elétrico (par)", 2.0, "Kit de vidro elétrico com fiação dedicada. Exige fotos da fiação para garantia.", null, null, "catalogo", 0, "vidro eletrico", [["Kit vidro elétrico (par)", 1]]],
    ["eletrica", "Instalação de farol de milha", 1.5, "Acessório não homologado pode afetar a garantia de carro novo.", null, null, "catalogo", 0, "farol milha", [["Kit farol de milha", 1]]],
    ["eletrica", "Troca de lâmpadas por LED (par)", 0.5, "Verificar homologação do LED para o modelo.", null, null, "catalogo", 0, "lampada led farol queimado", [["Lâmpada LED H4 (par)", 1]]],
    ["eletrica", "Instalação de alarme", 2.0, "Serviço regulado em alguns casos; exige fotos da fiação.", null, null, "catalogo", 0, "alarme", [["Alarme automotivo", 1]]],
    ["som_insulfilm", "Instalação de alto-falantes (par, porta)", 1.0, "Alto-falante compatível com o alojamento da porta.", null, null, "catalogo", 0, "som alto falante", [["Alto-falante 6'' (par)", 1]]],
    ["som_insulfilm", "Instalação de central multimídia", 2.0, "Central compatível com o modelo, com moldura e chicote.", null, null, "catalogo", 0, "multimidia radio tela", [["Central multimídia 7''", 1]]],
    ["som_insulfilm", "Instalação de sensor de ré", 1.0, "Sensores no para-choque com alerta sonoro.", null, null, "catalogo", 0, "sensor re estacionamento", [["Kit sensor de ré", 1]]],
    ["som_insulfilm", "Instalação de farol de milha", 1.5, "Acessório não homologado pode afetar a garantia de carro novo.", null, null, "catalogo", 0, "farol milha", [["Kit farol de milha", 1]]],
    ["lataria", "Retoque com pincel", 0.5, "Cobre lascas pequenas com tinta na cor original.", null, null, "pequeno", 0, "retoque pincel lasca", [["Tinta retoque (unidade)", 1]]],
    ["lataria", "Polimento técnico", 3.0, "Remove riscos superficiais e marcas de lavagem.", null, null, "pequeno", 0, "polimento risco", []],
    ["lataria", "Polimento de faróis", 1.0, "Recupera a transparência de faróis amarelados.", null, null, "pequeno", 0, "farol amarelado polimento", []],
    ["lataria", "Micropintura (risco localizado)", 2.0, "Pintura de área pequena sem repintar a peça inteira.", null, null, "pequeno", 0, "micropintura risco pintura", [["Tinta automotiva (litro)", 0.5]]],
    ["lataria", "Pintura de uma peça", 6.0, "Pintura completa de porta, capô ou para-lama, com cabine.", null, null, "pequeno", 0, "pintura porta capo paralama", [["Tinta automotiva (litro)", 1]]],
    ["lataria", "Pintura de rodas (4)", 4.0, "Pintura das quatro rodas.", null, null, "pequeno", 0, "roda pintura", [["Tinta automotiva (litro)", 1]]],
    ["lataria", "Banho de tinta (veículo inteiro)", 24.0, "Repintura geral. Orçamento final confirmado na vistoria.", null, null, "pequeno", 0, "banho tinta repintura", [["Tinta automotiva (litro)", 4]]],
    // Ar-condicionado (seção 8.6): preventivos com lembrete
    ["ar_condicionado", "Higienização do ar-condicionado", 1.0, "Elimina fungos e mau cheiro do sistema.", null, 6, "catalogo", 0, "ar condicionado cheiro higienizacao", []],
    ["ar_condicionado", "Troca do filtro de cabine", 0.5, "O filtro de cabine retém poeira e pólen do ar que entra no carro.", 15000, 12, "catalogo", 0, "filtro cabine ar condicionado", [["Filtro de cabine", 1]]],
    ["ar_condicionado", "Carga de gás", 1.0, "Recarga do gás refrigerante com teste de vazamento.", null, 24, "catalogo", 0, "ar condicionado nao gela gas carga", [["Gás refrigerante R134a (carga)", 1]]],
    ["ar_condicionado", "Diagnóstico do compressor", 1.5, "Teste do compressor, pressões e vazamentos.", null, null, "catalogo", 0, "compressor ar condicionado barulho", []],
    // Despachante (seção 8.9): preço fixo tabelado
    ["despachante", "Transferência de veículo", 1.0, "Transferência de propriedade com vistoria e emissão do CRV.", null, null, "catalogo", 350, "transferencia documento", []],
    ["despachante", "Licenciamento anual", 0.5, "Licenciamento com emissão do CRLV digital.", null, 12, "catalogo", 120, "licenciamento crlv", []],
    ["despachante", "Intenção de venda (ATPV-e)", 0.5, "Registro da intenção de venda para o fechamento entre particulares.", null, null, "catalogo", 90, "intencao venda atpv", []],
    ["despachante", "Segunda via de documento", 0.5, "Segunda via de CRV ou CRLV.", null, null, "catalogo", 150, "segunda via documento", []],
    // Vistoria (seção 8.10): preço fixo
    ["vistoria", "Cautelar completa", 1.0, "Vistoria de estrutura, pintura, chassi, motor e documentação com laudo na hora.", null, null, "catalogo", 250, "cautelar laudo vistoria", []],
    ["vistoria", "Vistoria condicionada (compra)", 1.0, "Vistoria antes da compra, com valor retido pelas duas partes.", null, null, "catalogo", 220, "vistoria compra condicionada", []],
    ["vistoria", "Vistoria de transferência", 0.5, "Vistoria exigida para a transferência.", null, null, "catalogo", 150, "vistoria transferencia", []],
  ];
  const insSP = db.prepare("INSERT INTO servico_pecas (servico_id, familia, quantidade) VALUES (?,?,?)");
  for (const s of servicos) {
    const r = insServ.run(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8]);
    for (const [familia, qtd] of s[9]) insSP.run(Number(r.lastInsertRowid), familia, qtd);
  }

  const insPeca = db.prepare(
    "INSERT INTO pecas (autopeca_id, familia, linha, marca, codigo, preco, garantia_meses, estoque, seguranca, prazo_dias) VALUES (?,?,?,?,?,?,?,?,?,?)"
  );
  const pecas: [string, string, string, string, number, number, number, number, number][] = [
    ["Óleo 5W30 (litro)", "original", "Volkswagen Original", "G052195", 62, 6, 40, 0, 1],
    ["Óleo 5W30 (litro)", "primeira", "Mobil", "M5W30", 45, 6, 100, 0, 1],
    ["Óleo 5W30 (litro)", "economica", "Lubrax", "L5W30", 32, 3, 60, 0, 1],
    ["Filtro de óleo", "original", "VW Original", "030115561", 58, 12, 10, 0, 2],
    ["Filtro de óleo", "primeira", "Mann", "W712", 35, 12, 30, 0, 1],
    ["Filtro de óleo", "economica", "Tecfil", "PSL55", 22, 6, 50, 0, 1],
    ["Filtro de ar", "primeira", "Mann", "C2774", 48, 12, 20, 0, 1],
    ["Filtro de ar", "economica", "Tecfil", "ARL8019", 29, 6, 25, 0, 1],
    ["Jogo de pastilhas dianteiras", "original", "VW Original", "5U0698151", 310, 24, 5, 1, 3],
    ["Jogo de pastilhas dianteiras", "primeira", "Bosch", "BB1234", 180, 12, 15, 1, 1],
    ["Jogo de pastilhas dianteiras", "economica", "Fras-le", "PD123", 110, 6, 20, 1, 1],
    ["Jogo de pastilhas dianteiras", "usada", "Desmontagem rastreada", "USD-0917", 60, 1, 2, 1, 1],
    ["Disco de freio dianteiro", "primeira", "Fremax", "BD5543", 220, 12, 8, 1, 1],
    ["Disco de freio dianteiro", "economica", "Hipper Freios", "HF123", 150, 6, 10, 1, 1],
    ["Kit correia dentada", "original", "VW Original", "030198119", 690, 24, 2, 0, 5],
    ["Kit correia dentada", "primeira", "Gates", "KS123", 420, 12, 6, 0, 2],
    ["Kit correia dentada", "economica", "Dayco", "KTB123", 290, 6, 4, 0, 2],
    ["Amortecedor dianteiro", "original", "VW Original", "6Q0413031", 520, 24, 2, 1, 5],
    ["Amortecedor dianteiro", "primeira", "Monroe", "G1234", 310, 12, 8, 1, 2],
    ["Amortecedor dianteiro", "economica", "Nakata", "HG123", 210, 6, 6, 1, 1],
    ["Bateria 60Ah", "primeira", "Moura", "M60GD", 520, 18, 10, 0, 1],
    ["Bateria 60Ah", "economica", "Zetta", "Z60D", 380, 12, 8, 0, 1],
    ["Pneu 185/65 R15", "original", "Pirelli P7", "P7-18565", 520, 60, 8, 1, 2],
    ["Pneu 185/65 R15", "primeira", "Goodyear", "GY-18565", 390, 60, 12, 1, 1],
    ["Pneu 185/65 R15", "economica", "Linglong", "LL-18565", 260, 24, 16, 1, 1],
    ["Kit vidro elétrico (par)", "primeira", "Tragial", "TR-VE2", 420, 12, 5, 0, 2],
    ["Kit vidro elétrico (par)", "economica", "Genérico", "GEN-VE2", 260, 6, 5, 0, 2],
    ["Kit farol de milha", "primeira", "Shocklight", "SL-FM", 280, 12, 6, 0, 1],
    ["Kit farol de milha", "economica", "Genérico", "GEN-FM", 150, 6, 10, 0, 1],
    ["Lâmpada LED H4 (par)", "primeira", "Philips", "PH-LEDH4", 190, 24, 10, 0, 1],
    ["Lâmpada LED H4 (par)", "economica", "Genérico", "GEN-LEDH4", 70, 6, 20, 0, 1],
    ["Alarme automotivo", "primeira", "Positron", "PX360", 350, 12, 6, 0, 1],
    ["Alarme automotivo", "economica", "Genérico", "GEN-AL", 180, 6, 6, 0, 1],
    ["Alto-falante 6'' (par)", "primeira", "Pioneer", "TS-1690", 320, 12, 6, 0, 1],
    ["Alto-falante 6'' (par)", "economica", "Bravox", "BV-6", 180, 6, 8, 0, 1],
    ["Central multimídia 7''", "primeira", "Pioneer", "DMH-A248", 1500, 12, 3, 0, 3],
    ["Central multimídia 7''", "economica", "Genérico", "GEN-MM7", 650, 6, 5, 0, 2],
    ["Kit sensor de ré", "primeira", "Tech One", "T1-SR4", 180, 12, 8, 0, 1],
    ["Kit sensor de ré", "economica", "Genérico", "GEN-SR4", 90, 6, 10, 0, 1],
    ["Tinta retoque (unidade)", "primeira", "Sherwin", "SW-RT", 45, 6, 20, 0, 1],
    ["Tinta automotiva (litro)", "primeira", "PPG", "PPG-L", 180, 12, 20, 0, 1],
    ["Tinta automotiva (litro)", "economica", "Genérico", "GEN-TL", 110, 6, 10, 0, 1],
    ["Filtro de cabine", "primeira", "Mann", "CU2545", 65, 12, 15, 0, 1],
    ["Filtro de cabine", "economica", "Tecfil", "ACP123", 38, 6, 20, 0, 1],
    ["Gás refrigerante R134a (carga)", "primeira", "Dupont", "R134A-600", 160, 12, 30, 0, 1],
    ["Gás refrigerante R134a (carga)", "economica", "Genérico", "GEN-R134", 110, 6, 20, 0, 1],
  ];
  for (const p of pecas) insPeca.run(AUTOPECA_ID, ...p);

  // Funcionários da Oficina do Zé (seção 7.3)
  const insFunc = db.prepare(
    "INSERT INTO funcionarios (prestador_id, nome, cpf, celular, funcao, ativo, pode_aprovar_retificacao, pode_vistoriar, pode_financeiro, codigo_convite, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?)"
  );
  insFunc.run(1, "José (dono)", "111.111.111-11", "(48) 99999-0001", "Dono / mecânico-chefe", 1, 1, 1, 1, "ZE-0001", agora);
  insFunc.run(1, "Marcos", "222.222.222-22", "(48) 99999-0002", "Mecânico", 1, 1, 1, 0, "ZE-0002", agora);
  insFunc.run(1, "Tiago", "333.333.333-33", "(48) 99999-0003", "Auxiliar", 1, 0, 1, 0, "ZE-0003", agora);
  insFunc.run(2, "Roberta (dona)", "444.444.444-44", "(48) 99999-0004", "Dona", 1, 1, 1, 1, "AC-0001", agora);

  // Estoque da Oficina do Zé (seção 7.2)
  const insEst = db.prepare(
    "INSERT INTO estoque (prestador_id, nome, codigo, marca, linha, quantidade, unidade, custo, preco_venda, minimo, familia) VALUES (?,?,?,?,?,?,?,?,?,?,?)"
  );
  insEst.run(1, "Óleo 5W30 a granel", "OL-5W30", "Mobil", "primeira", 38, "litro", 38, 45, 20, "Óleo 5W30 (litro)");
  insEst.run(1, "Filtro de óleo Mann W712", "W712", "Mann", "primeira", 6, "un", 28, 35, 5, "Filtro de óleo");
  insEst.run(1, "Pastilhas Bosch BB1234", "BB1234", "Bosch", "primeira", 2, "un", 150, 180, 3, "Jogo de pastilhas dianteiras");
  insEst.run(1, "Lâmpada H4 comum", "H4", "Osram", "primeira", 12, "un", 15, 25, 4, "");
  const insMov = db.prepare("INSERT INTO movimentos_estoque (item_id, tipo, quantidade, os_id, motivo, data) VALUES (?,?,?,?,?,?)");
  insMov.run(1, "entrada", 50, null, "Compra inicial (tambor)", "2026-10-01T10:00:00.000Z");
  insMov.run(1, "saida", 12, null, "Uso em serviços de outubro", "2026-10-25T10:00:00.000Z");

  // Contas a pagar (seção 7.4)
  const insConta = db.prepare("INSERT INTO contas_pagar (prestador_id, descricao, valor, vencimento, pago) VALUES (?,?,?,?,?)");
  insConta.run(1, "Aluguel", 3500, "2026-11-10", 1);
  insConta.run(1, "Energia elétrica", 620, "2026-11-15", 0);
  insConta.run(1, "Água", 140, "2026-11-18", 0);
  insConta.run(1, "AutoPeças Central (boleto)", 1280, "2026-11-20", 0);

  // Postos (seção 8.8): preços atualizados diariamente
  const insPosto = db.prepare("INSERT INTO postos (prestador_id, gasolina, etanol, diesel, recarga_eletrica, atualizado_em) VALUES (?,?,?,?,?,?)");
  insPosto.run(17, 6.19, 4.29, 6.09, 1, agora);
  insPosto.run(18, 5.99, 4.09, 5.95, 0, agora);
  insPosto.run(19, 0, 0, 0, 1, agora);

  // Duas OS concluídas e avaliadas para alimentar o ranking de exemplo.
  const insOS = db.prepare(
    `INSERT INTO ordens (cliente_id, veiculo_id, prestador_id, servico_id, funcionario_id, tipo, status, descricao, data_agendada, origem, linha_peca, pagamento, entrada_em, prazo_entrega, cronometro_inicio, cronometro_fim, saida_status, criado_em, atualizado_em, confirmado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  insOS.run(1, 1, 1, 1, 2, "preventiva", "concluida", "Troca de óleo de rotina.", "2026-10-12", "app", "primeira", "liberado", "2026-10-12T12:00:00.000Z", "2026-10-12", "2026-10-12T12:10:00.000Z", "2026-10-12T12:35:00.000Z", "aprovada", "2026-10-10T12:00:00.000Z", "2026-10-12T16:00:00.000Z", "2026-10-10T12:10:00.000Z");
  insOS.run(2, 3, 2, 2, null, "preventiva", "concluida", "Freio fazendo barulho.", "2026-10-20", "app", "primeira", "liberado", "2026-10-20T12:00:00.000Z", "2026-10-20", "2026-10-20T12:00:00.000Z", "2026-10-20T13:20:00.000Z", "aprovada", "2026-10-18T12:00:00.000Z", "2026-10-20T16:00:00.000Z", "2026-10-18T12:05:00.000Z");
  const insItem = db.prepare(
    `INSERT INTO itens_orcamento (os_id, tipo, descricao, grupo, quantidade, valor_unit, horas, explicacao_padrao, explicacao_mecanico, peca_id, familia, linha, garantia_meses, seguranca, encomendada)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  insItem.run(1, "peca", "Óleo 5W30 (litro) · Mobil", "defeito", 4, 45, 0, "O óleo lubrifica o motor.", "Óleo escuro e abaixo do nível.", 2, "Óleo 5W30 (litro)", "primeira", 6, 0, 1);
  insItem.run(1, "peca", "Filtro de óleo · Mann", "defeito", 1, 35, 0, "Retém impurezas do óleo.", "Trocado junto com o óleo.", 5, "Filtro de óleo", "primeira", 12, 0, 1);
  insItem.run(1, "mao_de_obra", "Troca de óleo e filtro", "defeito", 1, 0, 0.5, "", "", null, "", null, 0, 0, 0);
  insItem.run(2, "peca", "Jogo de pastilhas dianteiras · Bosch", "defeito", 1, 180, 0, "As pastilhas pressionam o disco para frear.", "Pastilhas com 2 mm, no limite.", 10, "Jogo de pastilhas dianteiras", "primeira", 12, 1, 1);
  insItem.run(2, "mao_de_obra", "Troca de pastilhas de freio", "defeito", 1, 0, 1, "", "", null, "", null, 0, 0, 0);
  const insAval = db.prepare(
    "INSERT INTO avaliacoes (os_id, prestador_id, cliente_id, nota, nota_atendimento, nota_preco, nota_prazo, nota_qualidade, comentario, resposta_prestador, data) VALUES (?,?,?,?,?,?,?,?,?,?,?)"
  );
  insAval.run(1, 1, 1, 5, 5, 4, 5, 5, "Rápido e honesto.", "Obrigado, Ana! Até a próxima revisão.", "2026-10-12T18:00:00.000Z");
  insAval.run(2, 2, 2, 4, 4, 3, 5, 4, "Bom serviço, um pouco caro.", "", "2026-10-20T18:00:00.000Z");

  // Favoritos: Ana tem a Oficina do Zé e o Lava Rápido Brilho
  const insFav = db.prepare("INSERT INTO favoritos (cliente_id, prestador_id, criado_em) VALUES (?,?,?)");
  insFav.run(1, 1, agora);
  insFav.run(1, 5, agora);

  // Campanhas (seções 3 e 7.9): uma promoção aprovada na faixa da Home, uma pendente
  const insCamp = db.prepare(
    `INSERT INTO campanhas (prestador_id, tipo, titulo, descricao, servico_id, preco_normal, preco_promocional, lote, vendidos, horas_exclusivas_premium, status, orcamento_diario, criado_em, aprovado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  const ontem = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
  insCamp.run(1, "promocao", "Troca de óleo Mobil por R$ 239", "Lote de 100 trocas para fazer caixa na semana. Inclui óleo 5W30 Mobil e filtro Mann.", 1, 289, 239, 100, 37, 4, "aprovada", 0, ontem, ontem);
  insCamp.run(5, "promocao", "Lavagem completa de terça: R$ 49", "Terças de manhã vazias. Lavagem completa com cera.", 7, 66, 49, 30, 4, 4, "aprovada", 0, agora, agora);
  insCamp.run(6, "faixa_home", "Vitrificação com 20% de desconto", "Proteção de 12 meses para a pintura.", 8, 900, 720, 0, 0, 4, "aprovada", 50, ontem, ontem);
  insCamp.run(2, "topo_lista", "AutoCenter Trindade no topo de freios", "Topo da lista para quem busca freios.", 2, 0, 0, 0, 0, 0, "pendente", 80, agora, null);

  // Categoria personalizada aprovada (aba Outros)
  const insCat = db.prepare(
    `INSERT INTO categorias_personalizadas (prestador_id, nome, descricao, regulada, licenca_informada, atende_domicilio, status, resposta_admin, criado_em, atualizado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  );
  insCat.run(9, "Socorro elétrico no local", "Atendimento de pane elétrica e bateria onde o carro estiver.", 0, 0, 1, "aprovado", "Aprovado. Reaproveita o fluxo do guincho.", agora, agora);
  const insSPers = db.prepare(
    "INSERT INTO servicos_personalizados (categoria_id, nome, tipo_preco, preco, incluido, tempo_medio_h, area_atendimento, garantia) VALUES (?,?,?,?,?,?,?,?)"
  );
  insSPers.run(1, "Chupeta / partida auxiliar", "fixo", 90, "Deslocamento até 15 km e teste da bateria", 0.5, "Grande Florianópolis", "Sem garantia (serviço emergencial)");
  insSPers.run(1, "Troca de bateria no local", "fixo", 150, "Deslocamento e instalação (bateria à parte)", 1, "Grande Florianópolis", "90 dias na instalação");
  insCat.run(10, "Instalação de rastreador", "Rastreador veicular com aplicativo.", 1, 0, 0, "em_analise", "", agora, agora);

  // Laudo cautelar aprovado do Civic (selo Certificado) e anúncios (seção 9)
  const insLaudo = db.prepare(
    "INSERT INTO laudos (veiculo_id, prestador_id, tipo, resultado, checklist, observacoes, solicitante_id, data_agendada, data) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  insLaudo.run(2, 21, "cautelar", "aprovado", JSON.stringify({ estrutura_ok: true, pintura_ok: true, chassi_ok: true, motor_ok: true, documentos_ok: true }), "Sem indícios de colisão. Pintura original.", 1, "2026-11-05", "2026-11-05T14:00:00.000Z");
  const insAn = db.prepare(
    "INSERT INTO anuncios (veiculo_id, vendedor_id, preco, classificacao, defeitos, descricao, fotos_padrao, status, criado_em) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  insAn.run(2, 1, 118900, "certificado", "[]", "Civic 2021 único dono, revisões no app, cautelar aprovada.", 1, "ativo", agora);
  insAn.run(4, 3, 112000, "bom_estado", "[]", "Corolla 2020 de garagem, revisado, pronto para financiar na loja.", 1, "ativo", agora);
  insAn.run(5, 3, 72000, "repasse", JSON.stringify(["parachoque", "pneus", "ar_condicionado"]), "Renegade para repasse: para-choque, pneus e ar para resolver.", 0, "ativo", agora);
  const insMsg = db.prepare("INSERT INTO mensagens (anuncio_id, de_cliente_id, texto, proposta_valor, data) VALUES (?,?,?,?,?)");
  insMsg.run(1, 2, "Oi Ana, aceita R$ 112 mil?", 112000, ontem);
  insMsg.run(1, 1, "Oi Carlos, o mínimo é 116 mil. O carro tem cautelar aprovada.", 0, agora);
  db.prepare("UPDATE mensagens SET para_cliente_id = 2 WHERE de_cliente_id = 1 AND anuncio_id = 1").run();

  semearFrota(db);
}
