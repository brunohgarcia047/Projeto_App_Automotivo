// Dados de exemplo do Módulo de Frotas: Car Locações (locadora), 1º BPM de Blumenau (órgão público)
// e uma empresa com frota. Tudo fictício, para testar as telas.
import type { DatabaseSync } from "node:sqlite";
import { hashSenha } from "./senha";

const DIA = 86400000;
const iso = (dias: number) => new Date(Date.now() + dias * DIA).toISOString();
const dia = (dias: number) => iso(dias).slice(0, 10);
function segundaFeira(offsetSemanas: number): string {
  const d = new Date();
  const dow = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - dow + offsetSemanas * 7);
  return d.toISOString().slice(0, 10);
}

export function semearFrota(db: DatabaseSync) {
  const agora = new Date().toISOString();
  const run = (sql: string, ...p: (string | number | null)[]) => Number(db.prepare(sql).run(...p).lastInsertRowid);

  // ---------- Frotistas ----------
  const insF = `INSERT INTO frotistas (nome, tipo, documento, cidade, plano, mensalidade, condicao, prazo_liberacao_dias, contato_mecanico, limite_km_mensal, custo_km_excedente, comissao_pct, taxa_fixa, taxa_fixa_periodo, criado_em)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
  const f1 = run(insF, "Car Locações", "locadora", "12.345.000/0001-10", "Blumenau", "teste gratuito", 0, "Teste gratuito de 30 dias; depois mensalidade de uso. Personalização fora do padrão: taxa de implantação.", 0, "(47) 3333-0001", 7000, 0.8, 0.1, 50, "mensal", agora);
  const f2 = run(insF, "1º BPM Blumenau (Polícia Militar)", "orgao_publico", "00.394.000/0001-00", "Blumenau", "gratuito em troca de marketing", 0, "Uso gratuito em troca de marketing. Aguardando autorização formal por escrito para usar o nome na divulgação.", 60, "(47) 99999-0190", 7000, 0.8, 0.1, 0, "mensal", agora);
  const f3 = run(insF, "Rota Sul Transportes", "empresa", "55.222.111/0001-77", "Joinville", "mensalidade", 299, "Mensalidade de uso.", 0, "", 7000, 0.8, 0.1, 0, "mensal", agora);

  // Oficinas próprias (mesmo módulo das oficinas parceiras)
  const insP = `INSERT INTO prestadores (nome, categoria, cidade, telefone, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta_min, agenda_aberta, frotista_id, criado_em)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
  const of1 = run(insP, "Oficina própria · Car Locações", "oficina", "Blumenau", "(47) 3333-0002", -26.9194, -49.0661, 90, 0, 0, "Oficina própria da locadora.", "[]", 10, 1, f1, agora);
  const of2 = run(insP, "Oficina própria · 1º BPM Blumenau", "oficina", "Blumenau", "(47) 3333-0190", -26.9194, -49.0661, 0, 0, 0, "Oficina do batalhão.", "[]", 10, 1, f2, agora);
  const of3 = run(insP, "Oficina própria · Rota Sul Transportes", "oficina", "Joinville", "(47) 3444-0003", -26.3045, -48.8487, 80, 0, 0, "Oficina própria da empresa.", "[]", 10, 1, f3, agora);
  db.prepare("UPDATE frotistas SET oficina_id = ? WHERE id = ?").run(of1, f1);
  db.prepare("UPDATE frotistas SET oficina_id = ? WHERE id = ?").run(of2, f2);
  db.prepare("UPDATE frotistas SET oficina_id = ? WHERE id = ?").run(of3, f3);

  // ---------- Usuários do frotista ----------
  const insU = "INSERT INTO usuarios_frota (frotista_id, nome, cpf, papel, ativo, convite, criado_em) VALUES (?,?,?,?,1,?,?)";
  run(insU, f1, "Luciana Prado", "100.100.100-10", "admin", "FR1-0001", agora);
  run(insU, f1, "Beto Mecânico", "100.100.100-11", "mecanico", "FR1-0002", agora);
  run(insU, f2, "Cap. Almeida", "200.200.200-20", "comando", "FR2-0001", agora);
  run(insU, f2, "Sd. Paulo", "200.200.200-21", "mecanico", "FR2-0002", agora);
  run(insU, f3, "Marta Souza", "300.300.300-30", "admin", "FR3-0001", agora);
  run(insU, f3, "Joel Mecânico", "300.300.300-31", "mecanico", "FR3-0002", agora);

  // ---------- Estoque das oficinas próprias (granel em litros) ----------
  const insE = "INSERT INTO estoque (prestador_id, nome, codigo, marca, linha, quantidade, unidade, custo, preco_venda, minimo, familia) VALUES (?,?,?,?,?,?,?,?,?,?,?)";
  run(insE, of1, "Óleo 5W30 a granel", "OL-5W30", "Mobil", "primeira", 120, "litro", 36, 0, 40, "Óleo 5W30 (litro)");
  run(insE, of1, "Filtro de óleo Mann", "W712", "Mann", "primeira", 10, "un", 28, 0, 4, "Filtro de óleo");
  run(insE, of1, "Pastilhas dianteiras Bosch", "BB1234", "Bosch", "primeira", 3, "un", 150, 0, 3, "Jogo de pastilhas dianteiras");
  run(insE, of2, "Óleo 5W30 a granel", "OL-5W30", "Mobil", "primeira", 38, "litro", 36, 0, 40, "Óleo 5W30 (litro)");
  run(insE, of2, "Filtro de óleo Mann", "W712", "Mann", "primeira", 12, "un", 28, 0, 5, "Filtro de óleo");
  run(insE, of2, "Pastilhas dianteiras Bosch", "BB1234", "Bosch", "primeira", 6, "un", 150, 0, 3, "Jogo de pastilhas dianteiras");
  run(insE, of3, "Óleo 15W40 a granel", "OL-15W40", "Lubrax", "economica", 200, "litro", 22, 0, 60, "");

  // ---------- Parceiros ----------
  const insPa = "INSERT INTO parceiros_frota (frotista_id, prestador_id, nome_convite, contato_convite, categoria, status, criado_em) VALUES (?,?,?,?,?,?,?)";
  run(insPa, f1, 1, "", "", "oficina", "vinculado", agora);
  run(insPa, f1, 5, "", "", "lavacao", "vinculado", agora);
  run(insPa, f1, 12, "", "", "lataria", "vinculado", agora);
  run(insPa, f1, 16, "", "", "ar_condicionado", "vinculado", agora);
  run(insPa, f1, null, "Proteção Veicular Segura+", "(47) 98888-1212", "protecao_veicular", "convidado", agora);
  run(insPa, f2, 8, "", "", "pneus", "vinculado", agora);
  run(insPa, f2, 2, "", "", "oficina", "vinculado", agora);

  // ---------- Plano de manutenção (base da previsão pelo km) ----------
  const insPl = "INSERT INTO plano_manutencao (frotista_id, item, intervalo_km, custo_estimado) VALUES (?,?,?,?)";
  run(insPl, f1, "Troca de óleo e filtro", 10000, 180);
  run(insPl, f1, "Troca de pastilhas de freio", 30000, 450);
  run(insPl, f2, "Troca de óleo e filtro", 10000, 280);
  run(insPl, f2, "Correia dentada", 80000, 1800);
  run(insPl, f2, "Troca de pastilhas de freio", 30000, 600);
  run(insPl, f2, "Troca de pneus", 40000, 3400);
  run(insPl, f3, "Troca de óleo e filtro", 15000, 320);

  // ---------- Proprietários (carros da locadora por procuração) ----------
  const insPr = "INSERT INTO proprietarios (frotista_id, nome, cpf, telefone) VALUES (?,?,?,?)";
  const pr1 = run(insPr, f1, "João Pereira", "111.222.333-44", "(47) 99111-0001");
  const pr2 = run(insPr, f1, "Marlene Voss", "222.333.444-55", "(47) 99111-0002");
  const pr3 = run(insPr, f1, "Edson Klein", "333.444.555-66", "(47) 99111-0003");

  // ---------- Veículos ----------
  const insV = `INSERT INTO veiculos_frota (frotista_id, proprietario_id, placa, marca, modelo, ano, renavam, km_atual, status, status_motivo, valor_semanal, qr_codigo, km_ultimo_oleo, data_ultimo_oleo, criado_em)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
  const insEv = "INSERT INTO eventos_status (veiculo_id, de, para, motivo, responsavel, data) VALUES (?,?,?,?,?,?)";
  const insKm = "INSERT INTO km_frota (veiculo_id, km, origem, data) VALUES (?,?,?,?)";
  function veic(f: number, prop: number | null, placa: string, marca: string, modelo: string, ano: number, renavam: string, km: number, status: string, motivo: string, semanal: number, kmOleo: number, kmDia: number, desdeStatus: number): number {
    const id = run(insV, f, prop, placa, marca, modelo, ano, renavam, km, status, motivo, semanal, "", kmOleo, dia(-60), agora);
    db.prepare("UPDATE veiculos_frota SET qr_codigo = ? WHERE id = ?").run(`VTR-${String(id).padStart(4, "0")}`, id);
    run(insEv, id, "", "disponivel", "Entrada na frota", "Sistema", iso(-90));
    if (status !== "disponivel") run(insEv, id, "disponivel", status, motivo || "Mudança de status", "Sistema", iso(desdeStatus));
    // histórico de km: 9 pontos semanais até hoje com a média diária informada
    for (let i = 8; i >= 0; i--) run(insKm, id, Math.round(km - kmDia * 7 * i), i === 0 ? "foto" : "digitado", iso(-7 * i));
    return id;
  }
  // Car Locações
  const v1 = veic(f1, pr1, "PLK1A11", "Chevrolet", "Onix 1.0", 2022, "10000000001", 38400, "com_usuario", "Vínculo contínuo com Rafael Dias", 680, 35000, 230, -30);
  const v2 = veic(f1, pr2, "PLK2B22", "Hyundai", "HB20 1.0", 2021, "10000000002", 52100, "disponivel", "", 650, 49000, 220, -1);
  const v3 = veic(f1, pr1, "PLK3C33", "Fiat", "Mobi Like", 2022, "10000000003", 29800, "manutencao", "Suspensão dianteira", 650, 27000, 210, -2);
  const v4 = veic(f1, pr3, "PLK4D44", "Renault", "Kwid Zen", 2021, "10000000004", 61200, "lavacao", "Devolução: lavação", 650, 58000, 200, -1);
  const v5 = veic(f1, pr2, "PLK5E55", "Fiat", "Argo Drive", 2022, "10000000005", 44000, "bloqueado", "Inconsistência na entrada: RENAVAM do documento do veículo (10000000099) não confere com o cadastro (10000000005).", 700, 40000, 0, -10);
  const v6 = veic(f1, pr3, "PLK6F66", "Volkswagen", "Gol 1.0", 2020, "10000000006", 77000, "disponivel", "", 650, 66000, 190, -1);
  // 1º BPM Blumenau (viaturas)
  const vt = (n: number, placa: string, marca: string, modelo: string, ano: number, km: number, status: string, motivo: string, kmOleo: number, desde: number) =>
    veic(f2, null, placa, marca, modelo, ano, `2000000000${n}`, km, status, motivo, 0, kmOleo, 120, desde);
  const p1 = vt(1, "QXY1A01", "Toyota", "Hilux SW4", 2021, 64200, "disponivel", "", 60000, -1);
  const p2 = vt(2, "QXY2B02", "Ford", "Ranger XLS", 2020, 91300, "com_usuario", "Turno em andamento", 88000, -1);
  const p3 = vt(3, "QXY3C03", "Chevrolet", "S10 LT", 2019, 118400, "manutencao", "Freios com ruído", 112000, -4);
  const p4 = vt(4, "QXY4D04", "Renault", "Duster", 2021, 55300, "aguardando_liberacao", "Câmbio com falha: aguardando liberação da licitação.", 50000, -35);
  const p5 = vt(5, "QXY5E05", "Chevrolet", "Spin", 2020, 73900, "disponivel", "", 70000, -1);
  const p6 = vt(6, "QXY6F06", "Fiat", "Toro", 2021, 78500, "disponivel", "", 72000, -1);
  const p7 = vt(7, "QXY7G07", "Jeep", "Renegade", 2019, 102600, "manutencao", "Suspensão e direção: parada.", 98000, -52);
  const p8 = vt(8, "QXY8H08", "Volkswagen", "Amarok", 2020, 85100, "disponivel", "", 80000, -1);
  void p1; void p8;
  // Rota Sul
  const r1 = veic(f3, null, "RSL1A10", "Mercedes-Benz", "Accelo 815", 2019, "30000000001", 142000, "disponivel", "", 0, 130000, 180, -1);
  veic(f3, null, "RSL2B20", "Iveco", "Daily 35S14", 2020, "30000000002", 98000, "disponivel", "", 0, 90000, 160, -1);
  veic(f3, null, "RSL3C30", "Fiat", "Fiorino", 2021, "30000000003", 54000, "manutencao", "Revisão geral", 0, 50000, 110, -3);
  void r1;

  // ---------- Clientes (motoristas da locadora e policial no perfil pessoal) ----------
  const insC = "INSERT INTO clientes (nome, telefone, email, documento, cidade, lat, lng, lat_trabalho, lng_trabalho, premium, codigo_indicacao, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)";
  const c4 = run(insC, "Rafael Dias", "(47) 99777-0004", "rafael@exemplo.com", "444.555.666-77", "Blumenau", -26.9194, -49.0661, -26.92, -49.07, 0, "RAFAEL04", agora);
  const c5 = run(insC, "Marina Costa", "(47) 99777-0005", "marina@exemplo.com", "555.666.777-88", "Blumenau", -26.9194, -49.0661, -26.92, -49.07, 0, "MARINA05", agora);
  run(insC, "Ricardo Alves (perfil pessoal)", "(47) 99777-0006", "ricardo@exemplo.com", "666.777.888-99", "Blumenau", -26.9194, -49.0661, -26.92, -49.07, 0, "RICARDO6", agora);

  // veículo do cliente ligado ao carro alugado (reaproveita km semanal, vistoria e prontuário do app)
  db.prepare("INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, porte, km_atual, documento_conferido, certificado, veiculo_frota_id, encerrado, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?,0,?)").run(c4, "PLK1A11", "Chevrolet", "Onix 1.0", 2022, "hatch", 38400, 1, 0, v1, agora);

  // ---------- Contrato, vínculo, vistoria de retirada ----------
  const ctr = run("INSERT INTO contratos (frotista_id, cliente_id, veiculo_id, pdf_nome, status, inicio, valor_semanal, criado_em) VALUES (?,?,?,?,?,?,?,?)", f1, c4, v1, "contrato-rafael-onix.pdf", "ativo", dia(-30), 680, iso(-30));
  const vin1 = run("INSERT INTO vinculos (veiculo_id, tipo, pessoa_tipo, pessoa_id, pessoa_nome, inicio, fim, contrato_id, tarefa_id, confirmado, criado_por) VALUES (?,?,?,?,?,?,NULL,?,NULL,1,?)", v1, "continuo", "cliente", c4, "Rafael Dias", iso(-30), ctr, "Luciana Prado");
  const checkOk = JSON.stringify({ frente_ok: true, tras_ok: true, lado_esq_ok: true, lado_dir_ok: true, pneus_ok: true, interior_ok: true, painel_ok: true });
  const checkRisco = JSON.stringify({ frente_ok: true, tras_ok: true, lado_esq_ok: true, lado_dir_ok: false, pneus_ok: true, interior_ok: true, painel_ok: true });
  const insVs = "INSERT INTO vistorias_frota (veiculo_id, vinculo_id, tipo, autor, checklist, km, observacoes, confirmado_usuario, fotos, video, data) VALUES (?,?,?,?,?,?,?,?,?,?,?)";
  run(insVs, v1, vin1, "retirada", "Luciana Prado", checkOk, 36500, "Carro em perfeito estado na retirada.", 1, 1, 1, iso(-30));
  run(insVs, v1, vin1, "mensal", "Rafael Dias", checkRisco, 38400, "Risco leve na porta direita.", 1, 1, 1, iso(-3));
  // viatura em turno com vistoria que tem problema relatado
  const pol = "INSERT INTO policiais (frotista_id, nome, registro, cpf, ativo, convite, senha_hash, ativado_em, criado_em) VALUES (?,?,?,?,?,?,?,?,?)";
  const pl1 = run(pol, f2, "Sd. Marcos Teixeira", "PM-45123-6", "101.101.101-01", 1, "PM-CONV-001", hashSenha("pm1234"), iso(-60), agora);
  run(pol, f2, "Cb. Ana Lima", "PM-38877-2", "102.102.102-02", 1, "PM-CONV-002", hashSenha("pm1234"), iso(-60), agora);
  const pl3 = run(pol, f2, "Sgt. Ricardo Alves", "PM-30412-9", "666.777.888-99", 1, "PM-CONV-003", hashSenha("pm1234"), iso(-60), agora);
  run(pol, f2, "Cb. Rodrigo Maia", "PM-41990-1", "104.104.104-04", 1, "PM-CONV-004", "", null, agora);
  run(pol, f2, "Sd. Bruna Reis", "PM-44001-5", "105.105.105-05", 0, "PM-CONV-005", hashSenha("pm1234"), iso(-90), agora);
  void pl3;
  const vinP2 = run("INSERT INTO vinculos (veiculo_id, tipo, pessoa_tipo, pessoa_id, pessoa_nome, inicio, fim, contrato_id, tarefa_id, confirmado, criado_por) VALUES (?,?,?,?,?,?,NULL,NULL,NULL,1,?)", p2, "turno", "policial", pl1, "Sd. Marcos Teixeira", iso(-0.3), "Sd. Marcos Teixeira");
  const checkProb = JSON.stringify({ frente_ok: true, tras_ok: true, lado_esq_ok: true, lado_dir_ok: true, pneus_ok: false, interior_ok: true, painel_ok: false });
  run(insVs, p2, vinP2, "turno_retirada", "Sd. Marcos Teixeira", checkProb, 91300, "Luz de injeção acesa no painel e pneu traseiro com desgaste.", 1, 1, 0, iso(-0.3));
  // turnos anteriores encerrados
  const vinP1 = run("INSERT INTO vinculos (veiculo_id, tipo, pessoa_tipo, pessoa_id, pessoa_nome, inicio, fim, contrato_id, tarefa_id, confirmado, criado_por) VALUES (?,?,?,?,?,?,?,NULL,NULL,1,?)", p5, "turno", "policial", pl1, "Sd. Marcos Teixeira", iso(-1.5), iso(-1.2), "Sd. Marcos Teixeira");
  run(insVs, p5, vinP1, "turno_retirada", "Sd. Marcos Teixeira", checkOk, 73700, "", 1, 1, 0, iso(-1.5));
  run(insVs, p5, vinP1, "turno_entrega", "Sd. Marcos Teixeira", JSON.stringify({ frente_ok: true, tras_ok: true, lado_esq_ok: true, lado_dir_ok: true, pneus_ok: true, interior_ok: true, painel_ok: false }), 73900, "Barulho ao frear.", 1, 1, 0, iso(-1.2));

  // ---------- Documentos ----------
  const insD = "INSERT INTO documentos_frota (frotista_id, dono_tipo, dono_id, tipo, nome_arquivo, dados, data) VALUES (?,?,?,?,?,?,?)";
  for (const v of [v1, v2, v3, v4, v5, v6]) run(insD, f1, "veiculo", v, "CRLV", `crlv-${v}.pdf`, "{}", agora);
  run(insD, f1, "pessoa", c4, "CNH", "cnh-rafael.pdf", JSON.stringify({ pessoa_tipo: "cliente" }), iso(-31));
  run(insD, f1, "pessoa", c4, "Comprovante de residência", "residencia-rafael.pdf", JSON.stringify({ pessoa_tipo: "cliente" }), iso(-31));
  run(insD, f1, "contrato", ctr, "Contrato assinado (PDF escaneado)", "contrato-rafael-onix.pdf", "{}", iso(-30));
  run(insD, f1, "proprietario", pr1, "Documento do proprietário", "doc-joao-pereira.pdf", "{}", iso(-90));
  run(insD, f1, "procuracao", v1, "Procuração", "procuracao-onix.pdf", "{}", iso(-90));
  for (const v of [p1, p2, p3, p4, p5, p6, p7, p8]) run(insD, f2, "veiculo", v, "CRLV", `crlv-vtr-${v}.pdf`, "{}", agora);

  // ---------- Pagamentos semanais (Pix por fora, comprovante anexado) ----------
  const insPg = "INSERT INTO pagamentos_semanais (contrato_id, semana, valor, vencimento, status, comprovante, motivo_recusa, conferido_por, conferido_em) VALUES (?,?,?,?,?,?,?,?,?)";
  run(insPg, ctr, segundaFeira(-3), 680, segundaFeira(-3), "verde", "pix-rafael-s1.png", "", "Luciana Prado", iso(-21));
  run(insPg, ctr, segundaFeira(-2), 680, segundaFeira(-2), "verde", "pix-rafael-s2.png", "", "Luciana Prado", iso(-14));
  run(insPg, ctr, segundaFeira(-1), 680, segundaFeira(-1), "amarelo", "pix-rafael-s3.png", "", "", null);
  run(insPg, ctr, segundaFeira(0), 680, segundaFeira(0), "vermelho", "", "", "", null);

  // ---------- Solicitações de locação e convite de balcão ----------
  run("INSERT INTO solicitacoes_locacao (frotista_id, cliente_id, veiculo_id, tipo, status, documentos, motivo, codigo, criado_em) VALUES (?,?,?,?,?,?,?,?,?)", f1, c5, v2, "novo", "pendente", "cnh-marina.pdf; residencia-marina.pdf", "", "", iso(-1));
  run("INSERT INTO convites_cliente (frotista_id, codigo, nome, cpf, veiculo_id, usado, criado_em) VALUES (?,?,?,?,?,0,?)", f1, "BALCAO-PEDRO1", "Pedro Nunes", "777.888.999-00", v6, agora);

  // ---------- Entrada de veículo (IA compara documentos): Argo bloqueado por inconsistência ----------
  run("INSERT INTO entradas_veiculo (veiculo_id, dados, resultado, inconsistencias, criado_em) VALUES (?,?,?,?,?)", v5, JSON.stringify({
    veiculo: { nome: "Marlene Voss", cpf: "222.333.444-55", placa: "PLK5E55", renavam: "10000000099" },
    proprietario: { nome: "Marlene Voss", cpf: "222.333.444-55" },
    procuracao: { nome: "Marlene Voss", cpf: "222.333.444-55", placa: "PLK5E55", renavam: "10000000005" },
  }), "inconsistente", JSON.stringify(["RENAVAM: documento do veículo (10000000099) difere da procuração e do cadastro (10000000005)."]), iso(-10));
  db.prepare("INSERT INTO eventos_status (veiculo_id, de, para, motivo, responsavel, data) VALUES (?,?,?,?,?,?)").run(v5, "disponivel", "bloqueado", "Bloqueio automático: inconsistência nos documentos", "Leitura da IA", iso(-10));

  // ---------- Tarefas ----------
  const insT = `INSERT INTO tarefas_frota (frotista_id, veiculo_id, tipo, titulo, descricao, prazo, espera, status, origem, solicitante, criado_em, iniciado_em, concluido_em, foto_conclusao, orc_pecas, orc_mao_obra, aprov_status, quem_paga, desconta_proprietario, custo_mao_obra, custo_pecas, diagnostico, grave, km_conclusao)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
  // fila da locadora
  const t1 = run(insT, f1, v3, "corretiva", "Barulho na suspensão dianteira", "Relato do motorista: estalo ao passar em buracos.", dia(2), 0, "iniciada", "relato", "Motorista anterior", iso(-3), iso(-2), null, 0, 0, 0, "aprovado", "locadora", 1, 0, 90, "", 0, 0);
  run(insT, f1, v6, "preventiva", "Troca de óleo e filtro", "Preventiva pelo km: passou do intervalo.", dia(1), 0, "pendente", "km", "Sistema", iso(-1), null, null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 0, 0);
  run(insT, f1, v2, "agendamento", "Revisão dos freios (cliente aguardando)", "Agendamento feito pelo motorista.", dia(0), 1, "pendente", "agendamento", "Rafael Dias", iso(0), null, null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 0, 0);
  run(insT, f1, v4, "lavacao", "Lavação e higienização", "Pedido na devolução.", dia(0), 0, "iniciada", "devolucao", "Luciana Prado", iso(-1), iso(-0.5), null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 0, 0);
  db.prepare("INSERT INTO pecas_tarefa (tarefa_id, estoque_id, descricao, quantidade, custo) VALUES (?,?,?,?,?)").run(t1, null, "Bieleta dianteira (1 un)", 1, 90);
  // histórico concluído (custo por veículo)
  run(insT, f1, v1, "preventiva", "Troca de óleo e filtro", "", "", 0, "concluida", "km", "Sistema", iso(-27), iso(-26), iso(-25), 1, 0, 0, "nenhum", "", 0, 60, 120, "", 0, 35000);
  run(insT, f1, v2, "preventiva", "Troca de pastilhas de freio", "", "", 0, "concluida", "km", "Sistema", iso(-42), iso(-41), iso(-40), 1, 0, 0, "aprovado", "locadora", 1, 150, 370, "", 0, 49000);
  run(insT, f1, v3, "corretiva", "Troca de correia dentada", "", "", 0, "concluida", "relato", "Motorista", iso(-55), iso(-52), iso(-50), 1, 0, 0, "aprovado", "locadora", 1, 400, 1500, "", 0, 24000);
  run(insT, f1, v6, "corretiva", "Alinhamento e balanceamento", "", "", 0, "concluida", "relato", "Motorista", iso(-32), iso(-31), iso(-30), 1, 0, 0, "aprovado", "motorista", 0, 130, 220, "", 0, 70000);
  // fila do batalhão
  run(insT, f2, p3, "corretiva", "Freios com ruído", "Relato do policial: chiado e pedal baixo.", dia(1), 0, "iniciada", "relato", "Sd. Marcos Teixeira", iso(-5), iso(-4), null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 0, 0);
  run(insT, f2, p4, "corretiva", "Câmbio com falha", "Diagnóstico do mecânico: trocas bruscas e luz de câmbio. Peça e serviço dependem da licitação.", "", 0, "pendente", "diagnostico", "Sd. Paulo", iso(-35), null, null, 0, 0, 0, "nenhum", "", 0, 0, 0, "Câmbio automático: solenoides e óleo ATF. Fotos e vídeo anexados. Lista de peças: kit solenoides, filtro e fluido ATF (12 L).", 0, 0);
  run(insT, f2, p7, "corretiva", "Suspensão e direção", "Folga na caixa de direção e buchas gastas.", "", 0, "encaminhada", "diagnostico", "Sd. Paulo", iso(-52), iso(-50), null, 0, 0, 0, "nenhum", "", 0, 0, 0, "Caixa de direção com folga. Encaminhada para a licitação.", 0, 0);
  run(insT, f2, p2, "relato", "Luz de injeção acesa no painel", "Relato do turno: luz acesa e pneu traseiro gasto.", dia(0), 0, "pendente", "relato", "Sd. Marcos Teixeira", iso(-0.3), null, null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 1, 0);
  run(insT, f2, p5, "relato", "Barulho ao frear", "Relato do turno anterior.", dia(2), 0, "pendente", "relato", "Sd. Marcos Teixeira", iso(-1.2), null, null, 0, 0, 0, "nenhum", "", 0, 0, 0, "", 0, 0);
  run(insT, f2, p1, "preventiva", "Troca de óleo e filtro", "", "", 0, "concluida", "km", "Sistema", iso(-40), iso(-40), iso(-39), 1, 0, 0, "nenhum", "", 0, 60, 220, "", 0, 60000);
  run(insT, f2, p8, "preventiva", "Troca de pneus", "", "", 0, "concluida", "km", "Sistema", iso(-30), iso(-30), iso(-28), 1, 0, 0, "nenhum", "", 0, 200, 3200, "", 0, 80000);
  // preventiva pelo km da viatura 6 (Toro perto da correia dentada) fica sem tarefa: aparece na previsão e vira tarefa ao abrir a fila
  void p6;

  // ---------- Pedido direto de peça do mecânico (aparece no financeiro do administrador) ----------
  db.prepare("INSERT INTO pedidos_compra (prestador_id, peca_id, quantidade, status, os_id, veiculo_frota_id, tarefa_id, criado_em) VALUES (?,?,?,'pedido',NULL,?,?,?)").run(of1, 10, 1, v3, t1, iso(-1));

  // ---------- Acessos de teste (login por CPF/CNPJ + senha). Ficam só aqui, não aparecem na tela. ----------
  // Cliente: Ana Souza (CPF 123.456.789-00) · senha cliente123
  db.prepare("UPDATE clientes SET senha_hash = ? WHERE documento = ?").run(hashSenha("cliente123"), "123.456.789-00");
  // Proprietário de carro da locadora entra como cliente: João Pereira (CPF 111.222.333-44) · senha cliente123
  const joao = run(insC, "João Pereira", "(47) 99111-0001", "joao@exemplo.com", "111.222.333-44", "Blumenau", -26.9194, -49.0661, -26.92, -49.07, 0, "JOAO0001", agora);
  db.prepare("UPDATE clientes SET senha_hash = ? WHERE id = ?").run(hashSenha("cliente123"), joao);
  // Policial com convite aceito entra como cliente: Sd. Marcos Teixeira (CPF 101.101.101-01) · senha pm1234
  const marcos = run(insC, "Sd. Marcos Teixeira", "(47) 99111-0101", "", "101.101.101-01", "Blumenau", -26.9194, -49.0661, -26.92, -49.07, 0, "MARCOS01", agora);
  db.prepare("UPDATE clientes SET senha_hash = ? WHERE id = ?").run(hashSenha("pm1234"), marcos);
  // Os demais clientes de exemplo (Carlos, Garagem Ilha Motors, Rafael, Marina, Ricardo) também usam a senha cliente123
  db.prepare("UPDATE clientes SET senha_hash = ? WHERE senha_hash = ''").run(hashSenha("cliente123"));
  // Prestador: AutoCenter Trindade (CNPJ 11.111.111/0001-11) · admin Roberta / prestador123 · funcionário Marcelo / func1234
  db.prepare("UPDATE prestadores SET documento = ?, admin_nome = ?, admin_senha_hash = ? WHERE id = 2").run("11.111.111/0001-11", "Roberta", hashSenha("prestador123"));
  // Demais prestadores de exemplo: CNPJ NN.000.000/0001-00 (NN = número do prestador, 01 a 21), administrador "Admin", senha prestador123
  {
    const hashPrest = hashSenha("prestador123");
    const lista = db.prepare("SELECT id FROM prestadores WHERE frotista_id IS NULL AND documento = ''").all() as unknown as { id: number }[];
    for (const p of lista) db.prepare("UPDATE prestadores SET documento = ?, admin_nome = ?, admin_senha_hash = ? WHERE id = ?").run(`${String(p.id).padStart(2, "0")}.000.000/0001-00`, "Admin", hashPrest, p.id);
  }
  const marcelo = run("INSERT INTO funcionarios (prestador_id, nome, cpf, celular, funcao, ativo, pode_aprovar_retificacao, pode_vistoriar, pode_financeiro, codigo_convite, criado_em) VALUES (2,?,?,?,?,1,0,1,0,?,?)", "Marcelo", "555.555.555-55", "(48) 99999-0005", "Mecânico", "AC-0002", agora);
  db.prepare("UPDATE funcionarios SET senha_hash = ? WHERE id = ?").run(hashSenha("func1234"), marcelo);
  // Frotistas (Car Locações, 1º BPM, Rota Sul): todos os usuários de exemplo com a senha frota123
  const hashFrota = hashSenha("frota123");
  db.prepare("UPDATE usuarios_frota SET senha_hash = ?").run(hashFrota);
}
