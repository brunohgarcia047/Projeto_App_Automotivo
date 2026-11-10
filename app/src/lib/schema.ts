// Criação das tabelas e dados de exemplo (seed) para testar o protótipo.
import type { DatabaseSync } from "node:sqlite";

export function criarTabelas(db: DatabaseSync) {
  db.exec(`
  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    cidade TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    premium INTEGER NOT NULL DEFAULT 0,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS veiculos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    placa TEXT NOT NULL,
    marca TEXT NOT NULL,
    modelo TEXT NOT NULL,
    ano INTEGER NOT NULL,
    km_atual INTEGER NOT NULL DEFAULT 0,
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
    checklist TEXT NOT NULL DEFAULT '{}',
    observacoes TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS prestadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    cidade TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    valor_hora REAL NOT NULL DEFAULT 0,
    patrocinado INTEGER NOT NULL DEFAULT 0,
    novo INTEGER NOT NULL DEFAULT 0,
    descricao TEXT NOT NULL DEFAULT '',
    especialidades TEXT NOT NULL DEFAULT '[]',
    tempo_resposta_min INTEGER NOT NULL DEFAULT 30,
    criado_em TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS servicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria TEXT NOT NULL,
    nome TEXT NOT NULL,
    tempo_padrao_h REAL NOT NULL,
    descricao_padrao TEXT NOT NULL DEFAULT '',
    intervalo_km INTEGER,
    intervalo_meses INTEGER
  );
  CREATE TABLE IF NOT EXISTS pecas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    preco REAL NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ordens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    servico_id INTEGER REFERENCES servicos(id),
    tipo TEXT NOT NULL,
    status TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    data_agendada TEXT NOT NULL DEFAULT '',
    origem TEXT NOT NULL DEFAULT 'app',
    motivo_recusa TEXT,
    observacao_prestador TEXT NOT NULL DEFAULT '',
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
    explicacao_mecanico TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS avaliacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    os_id INTEGER NOT NULL REFERENCES ordens(id),
    prestador_id INTEGER NOT NULL REFERENCES prestadores(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    nota INTEGER NOT NULL,
    comentario TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL
  );
  `);
}

export function semearDados(db: DatabaseSync) {
  const total = db.prepare("SELECT COUNT(*) AS n FROM prestadores").get() as { n: number };
  if (total.n > 0) return;

  const agora = new Date().toISOString();

  // Centro de referência: Florianópolis (coordenadas aproximadas).
  const insCliente = db.prepare(
    "INSERT INTO clientes (nome, telefone, email, cidade, lat, lng, premium, criado_em) VALUES (?,?,?,?,?,?,?,?)"
  );
  insCliente.run("Ana Souza", "(48) 99999-1111", "ana@exemplo.com", "Florianópolis", -27.5954, -48.548, 0, agora);
  insCliente.run("Carlos Lima", "(48) 98888-2222", "carlos@exemplo.com", "São José", -27.6136, -48.6366, 1, agora);

  const insVeiculo = db.prepare(
    "INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, km_atual, criado_em) VALUES (?,?,?,?,?,?,?)"
  );
  insVeiculo.run(1, "ABC1D23", "Volkswagen", "Gol 1.6", 2018, 68500, agora);
  insVeiculo.run(1, "XYZ9H87", "Honda", "Civic 2.0", 2021, 32100, agora);
  insVeiculo.run(2, "KLM4P56", "Fiat", "Strada 1.4", 2016, 121000, agora);

  const insKm = db.prepare("INSERT INTO registros_km (veiculo_id, km, origem, data) VALUES (?,?,?,?)");
  insKm.run(1, 65000, "vistoria", "2026-09-01T10:00:00.000Z");
  insKm.run(1, 67200, "cliente_foto", "2026-10-10T10:00:00.000Z");
  insKm.run(1, 68500, "cliente_foto", "2026-11-03T10:00:00.000Z");
  insKm.run(2, 32100, "vistoria", "2026-11-01T10:00:00.000Z");
  insKm.run(3, 121000, "cliente_foto", "2026-11-05T10:00:00.000Z");

  const insPrest = db.prepare(
    `INSERT INTO prestadores (nome, categoria, cidade, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta_min, criado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  const prestadores: [string, string, string, number, number, number, number, number, string, string[], number][] = [
    ["Oficina do Zé", "oficina", "Florianópolis", -27.59, -48.55, 120, 0, 0, "Mecânica geral, revisões e freios. 15 anos de experiência.", ["Volkswagen", "Fiat", "Chevrolet", "Freios", "Suspensão", "Motor"], 12],
    ["AutoCenter Trindade", "oficina", "Florianópolis", -27.6, -48.52, 150, 1, 0, "Centro automotivo completo com scanner e alinhamento.", ["Honda", "Toyota", "Hyundai", "Injeção eletrônica", "Freios", "Motor"], 8],
    ["Mecânica Nova Era", "oficina", "São José", -27.61, -48.63, 95, 0, 1, "Oficina nova, preço justo e atendimento rápido.", ["Fiat", "Volkswagen", "Renault", "Suspensão", "Freios"], 20],
    ["Garagem Premium", "oficina", "Florianópolis", -27.58, -48.53, 190, 0, 0, "Especializada em importados e linha premium.", ["Honda", "Toyota", "BMW", "Mercedes", "Injeção eletrônica"], 25],
    ["Lava Rápido Brilho", "lavacao", "Florianópolis", -27.597, -48.545, 60, 0, 0, "Lavagem simples, completa e polimento.", ["Lavagem", "Polimento", "Higienização"], 15],
    ["Estética Automotiva Shine", "lavacao", "São José", -27.615, -48.64, 90, 1, 0, "Estética completa, vitrificação e PPF.", ["Vitrificação", "Polimento", "Higienização", "PPF"], 10],
    ["Guincho 24h Ilha", "guincho", "Florianópolis", -27.6, -48.55, 0, 0, 0, "Atendimento 24 horas na Grande Florianópolis.", ["Plataforma", "Leve", "Utilitário"], 5],
    ["Pneus & Cia", "pneus", "Florianópolis", -27.592, -48.56, 80, 0, 0, "Venda e instalação de pneus, alinhamento e balanceamento.", ["Pneus", "Alinhamento", "Balanceamento"], 18],
    ["Elétrica do Paulo", "eletrica", "São José", -27.62, -48.63, 110, 0, 0, "Auto elétrica, baterias e alternadores.", ["Bateria", "Alternador", "Chicote", "Iluminação"], 22],
    ["Som & Film Center", "som_insulfilm", "Florianópolis", -27.588, -48.54, 100, 0, 0, "Som automotivo, alarmes e insulfilm.", ["Insulfilm", "Som", "Alarme", "Multimídia"], 30],
  ];
  for (const p of prestadores) {
    insPrest.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], JSON.stringify(p[9]), p[10], agora);
  }

  const insServ = db.prepare(
    "INSERT INTO servicos (categoria, nome, tempo_padrao_h, descricao_padrao, intervalo_km, intervalo_meses) VALUES (?,?,?,?,?,?)"
  );
  const servicos: [string, string, number, string, number | null, number | null][] = [
    ["oficina", "Troca de óleo e filtro", 0.5, "O óleo lubrifica o motor e reduz o desgaste. O filtro retém impurezas.", 10000, 12],
    ["oficina", "Troca de pastilhas de freio", 1.0, "As pastilhas pressionam o disco para frear o carro. Gastas, aumentam a distância de frenagem.", 30000, null],
    ["oficina", "Troca de correia dentada", 2.5, "A correia sincroniza o motor. Se arrebentar, causa danos graves.", 60000, 48],
    ["oficina", "Revisão completa", 3.0, "Checagem geral: fluidos, freios, suspensão, filtros e luzes.", 10000, 12],
    ["oficina", "Diagnóstico com scanner", 1.0, "Leitura dos códigos de erro da central eletrônica.", null, null],
    ["oficina", "Troca de amortecedores", 2.0, "Os amortecedores controlam a oscilação da suspensão e a estabilidade.", 60000, null],
    ["lavacao", "Lavagem completa", 1.0, "Lavagem externa e limpeza interna.", null, 1],
    ["lavacao", "Polimento", 3.0, "Remove riscos leves e recupera o brilho da pintura.", null, 12],
    ["lavacao", "Higienização interna", 2.0, "Limpeza profunda de bancos, carpete e ar-condicionado.", null, 6],
    ["guincho", "Reboque", 1.0, "Transporte do veículo em plataforma.", null, null],
    ["pneus", "Alinhamento e balanceamento", 1.0, "Ajusta a geometria e equilibra as rodas. Evita desgaste irregular.", 10000, 6],
    ["pneus", "Troca de pneus (4)", 1.5, "Pneus com sulco abaixo de 1,6 mm são ilegais e perigosos.", 40000, null],
    ["eletrica", "Troca de bateria", 0.5, "A bateria alimenta a partida e os sistemas elétricos.", null, 36],
    ["som_insulfilm", "Aplicação de insulfilm", 2.0, "Película que reduz calor e protege o interior. Transparência mínima exigida por lei.", null, null],
    ["som_insulfilm", "Instalação de som/multimídia", 2.0, "Instalação de central multimídia compatível com o modelo.", null, null],
  ];
  for (const s of servicos) insServ.run(...s);

  const insPeca = db.prepare("INSERT INTO pecas (nome, preco) VALUES (?,?)");
  const pecas: [string, number][] = [
    ["Óleo 5W30 sintético (litro)", 45],
    ["Filtro de óleo", 35],
    ["Filtro de ar", 48],
    ["Jogo de pastilhas de freio dianteiras", 180],
    ["Disco de freio dianteiro (unidade)", 220],
    ["Kit correia dentada", 420],
    ["Amortecedor dianteiro (unidade)", 310],
    ["Bateria 60Ah", 520],
    ["Pneu 185/65 R15", 390],
    ["Película insulfilm (rolo/metro)", 60],
    ["Lâmpada H4", 25],
  ];
  for (const p of pecas) insPeca.run(...p);

  // Duas OS concluídas e avaliadas para alimentar o ranking de exemplo.
  const insOS = db.prepare(
    `INSERT INTO ordens (cliente_id, veiculo_id, prestador_id, servico_id, tipo, status, descricao, data_agendada, origem, criado_em, atualizado_em, confirmado_em)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  );
  insOS.run(1, 1, 1, 1, "preventiva", "concluida", "Troca de óleo de rotina.", "2026-10-12", "app", "2026-10-10T12:00:00.000Z", "2026-10-12T16:00:00.000Z", "2026-10-10T12:10:00.000Z");
  insOS.run(2, 3, 2, 2, "preventiva", "concluida", "Freio fazendo barulho.", "2026-10-20", "app", "2026-10-18T12:00:00.000Z", "2026-10-20T16:00:00.000Z", "2026-10-18T12:05:00.000Z");
  const insItem = db.prepare(
    "INSERT INTO itens_orcamento (os_id, tipo, descricao, grupo, quantidade, valor_unit, horas, explicacao_padrao, explicacao_mecanico) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  insItem.run(1, "peca", "Óleo 5W30 sintético (litro)", "defeito", 4, 45, 0, "O óleo lubrifica o motor.", "Óleo escuro e abaixo do nível.");
  insItem.run(1, "peca", "Filtro de óleo", "defeito", 1, 35, 0, "Retém impurezas do óleo.", "Trocado junto com o óleo.");
  insItem.run(1, "mao_de_obra", "Troca de óleo e filtro", "defeito", 1, 0, 0.5, "", "");
  insItem.run(2, "peca", "Jogo de pastilhas de freio dianteiras", "defeito", 1, 180, 0, "As pastilhas pressionam o disco para frear.", "Pastilhas com 2 mm, no limite.");
  insItem.run(2, "mao_de_obra", "Troca de pastilhas de freio", "defeito", 1, 0, 1, "", "");
  const insAval = db.prepare(
    "INSERT INTO avaliacoes (os_id, prestador_id, cliente_id, nota, comentario, data) VALUES (?,?,?,?,?,?)"
  );
  insAval.run(1, 1, 1, 5, "Rápido e honesto.", "2026-10-12T18:00:00.000Z");
  insAval.run(2, 2, 2, 4, "Bom serviço, um pouco caro.", "2026-10-20T18:00:00.000Z");
}
