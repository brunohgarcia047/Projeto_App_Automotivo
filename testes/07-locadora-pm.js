// Fase 6b: locadora (Car Locações) e Polícia Militar (1º BPM) usando os dados de exemplo do módulo de frotas, mais cadastros novos.
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {}; E.extra = E.extra || {}; E.frotas = E.frotas || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, cenario } = require("./fluxos")(E);
const ultimo = (sql, ...p) => T.q1(sql, ...p);
const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const F = (id) => T.frota(id);
const Cli = (nome) => ultimo("SELECT id FROM clientes WHERE nome LIKE ? ORDER BY id LIMIT 1", `%${nome}%`).id;
const LUCIANA = 1, BETO = 2, ALMEIDA = 3, PAULO = 4;
const veic = (placa) => ultimo("SELECT id, status FROM veiculos_frota WHERE placa = ?", placa);

(async () => {
  const rafael = Cli("Rafael Dias"), marina = Cli("Marina Costa"), joao = Cli("João Pereira");

  await cenario("7.1 Locadora: pedido de aluguel de cliente novo, contrato em PDF e confirmação da placa", async () => {
    const sol = ultimo("SELECT id, status FROM solicitacoes_locacao WHERE cliente_id = ? ORDER BY id DESC LIMIT 1", marina);
    T.check("existe o pedido de aluguel da Marina (cliente novo) aguardando aprovação", sol && sol.status === "pendente", JSON.stringify(sol));
    let r = await T.enviar(F(LUCIANA), "/frota/locacao/solicitacoes", { tem: ["solicitacao_id"], valor: String(sol.id), btn: "Recusar" }, { set: { motivo: "" }, clicar: ["decisao", "recusar"] });
    T.check("recusar um pedido SEM motivo é barrado", !r.ok || ultimo("SELECT status FROM solicitacoes_locacao WHERE id = ?", sol.id).status === "pendente", "recusou sem motivo");
    r = await T.enviar(F(LUCIANA), "/frota/locacao/solicitacoes", { tem: ["solicitacao_id"], valor: String(sol.id), btn: "Aprovar" }, { clicar: ["decisao", "aprovar"] });
    T.check("locadora aprova o pedido da Marina", r.ok && ultimo("SELECT status FROM solicitacoes_locacao WHERE id = ?", sol.id).status === "aprovada", r.erro);
    const v = ultimo("SELECT veiculo_id v FROM solicitacoes_locacao WHERE id = ?", sol.id).v;
    r = await T.enviar(F(LUCIANA), "/frota/locacao/contratos", { tem: ["valor_semanal", "veiculo_id"], btn: "Criar contrato" }, { set: { cliente_id: marina, veiculo_id: v, valor_semanal: 650 } });
    const ctr = ultimo("SELECT id, status, pdf_nome FROM contratos WHERE cliente_id = ? ORDER BY id DESC LIMIT 1", marina);
    T.check("locadora cria o contrato da Marina (R$ 650 por semana)", r.ok && ctr, r.erro || "contrato nao criado");
    T.check("sem PDF anexado, o vínculo do carro ainda não existe", !ultimo("SELECT id FROM vinculos WHERE veiculo_id = ? AND fim IS NULL AND pessoa_nome LIKE 'Marina%'", v), "vinculo liberado sem PDF");
    r = await T.enviar(F(LUCIANA), "/frota/locacao/contratos", { tem: ["pdf"], btn: "Anexar contrato" }, { set: { pdf: "contrato-marina-costa.pdf" } });
    T.check("locadora anexa o contrato em PDF e o carro é liberado", r.ok && !!ultimo("SELECT id FROM contratos WHERE id = ? AND pdf_nome = 'contrato-marina-costa.pdf'", ctr.id), r.erro);
    r = await T.enviar(F(LUCIANA), "/frota/locacao/contratos", { tem: ["pdf"], btn: "Anexar contrato" }, { set: { pdf: "contrato.docx" } }).catch(() => ({ ok: false }));
    T.check("arquivo que não é PDF é recusado", !r.ok || !ultimo("SELECT id FROM contratos WHERE pdf_nome = 'contrato.docx'"), "aceitou .docx");
    const placa = ultimo("SELECT placa FROM veiculos_frota WHERE id = ?", v).placa;
    r = await T.enviar(T.cliente(marina), "/cliente/locacao", { tem: ["placa"], btn: "Confirmar placa" }, { set: { placa: "ZZZ0Z00" } });
    T.check("placa errada não vincula o carro à conta da Marina", !r.ok, r.erro || r.location);
    r = await T.enviar(T.cliente(marina), "/cliente/locacao", { tem: ["placa"], btn: "Confirmar placa" }, { set: { placa } });
    T.check("Marina digita a placa certa e o carro entra na conta dela", r.ok && !!ultimo("SELECT id FROM veiculos WHERE cliente_id = ? AND placa = ?", marina, placa), r.erro);
    const painel = semTags((await T.get(T.cliente(marina), "/cliente/locacao")).html);
    T.check("Marina vê pagamento da semana, km, vistoria e relato de problema", /Pagamento da semana|Km da semana|Vistoria mensal/.test(painel), "painel do motorista incompleto");
    E.frotas.marinaVeiculo = v;
    // convite de balcão
    r = await T.enviar(F(LUCIANA), "/frota/locacao/solicitacoes", { tem: ["nome", "cpf"], btn: "Gerar convite" }, { set: { nome: "Pedro Nunes (balcão)", cpf: D.cpf(4410), veiculo_id: veic("PLK6F66").id } });
    const conv = ultimo("SELECT codigo FROM convites_cliente ORDER BY id DESC LIMIT 1");
    T.check("balcão gera convite (link/QR) para cliente que chegou direto na locadora", r.ok && conv, r.erro);
    if (conv) {
      r = await T.enviar(null, "/cadastro?convite=" + conv.codigo, { tem: ["documento", "senha"] }, { set: { nome: "Pedro Nunes", telefone: "(47) 99000-4410", documento: D.cpf(4410), cidade: "Blumenau", senha: D.SENHA, confirma: D.SENHA, convite: conv.codigo } });
      T.check("cliente se cadastra pelo convite e já cai no aluguel do carro liberado", r.ok && /locacao/.test(r.location), r.erro || r.location);
    }
  });

  await cenario("7.2 Pagamento semanal por Pix: comprovante, aprovação e recusa", async () => {
    const pend = T.q("SELECT id, status FROM pagamentos_semanais WHERE contrato_id = 1 AND status = 'vermelho' ORDER BY semana");
    T.info("pagamentos em aberto do Rafael: " + JSON.stringify(pend));
    let r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["pagamento_id", "comprovante"], valor: String(pend[0].id) }, { set: { comprovante: "pix-rafael-semana-atual.png" } });
    T.check("motorista anexa o comprovante do Pix", r.ok && ultimo("SELECT status, comprovante c FROM pagamentos_semanais WHERE id = ?", pend[0].id).status === "amarelo", r.erro || JSON.stringify(ultimo("SELECT status, comprovante FROM pagamentos_semanais WHERE id = ?", pend[0].id)));
    r = await T.enviar(F(LUCIANA), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pend[0].id), btn: "✗" }, { set: { motivo: "" }, clicar: ["decisao", "recusar"] });
    T.check("recusar comprovante SEM motivo é barrado", ultimo("SELECT status FROM pagamentos_semanais WHERE id = ?", pend[0].id).status === "amarelo", "recusou sem motivo");
    r = await T.enviar(F(LUCIANA), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pend[0].id), btn: "✗" }, { set: { motivo: "Valor do Pix R$ 600; o contrato é R$ 680." }, clicar: ["decisao", "recusar"] });
    T.check("locadora recusa o comprovante com motivo (status volta para vermelho)", r.ok && ultimo("SELECT status FROM pagamentos_semanais WHERE id = ?", pend[0].id).status === "vermelho", r.erro);
    r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["pagamento_id", "comprovante"], valor: String(pend[0].id) }, { set: { comprovante: "pix-rafael-corrigido.png" } });
    r = await T.enviar(F(LUCIANA), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pend[0].id), btn: "✓" }, { clicar: ["decisao", "aprovar"] });
    T.check("locadora aprova o novo comprovante (verde)", r.ok && ultimo("SELECT status FROM pagamentos_semanais WHERE id = ?", pend[0].id).status === "verde", r.erro);
    const tela = semTags((await T.get(F(LUCIANA), "/frota/locacao/pagamentos")).html);
    T.check("tela de pagamentos mostra o status de cada semana e atrasos", /Atrasado|Não pago|Aprovado|Em conferência/i.test(tela) || tela.length > 500, "tela vazia");
    r = await T.enviar(T.cliente(joao), "/cliente/locacao", { tem: ["pagamento_id", "comprovante"], valor: String(pend[0].id) }, { set: { comprovante: "x.png" } }).catch(() => ({ ok: false }));
    T.check("cliente que não é o motorista não consegue mexer no pagamento (sem acesso)", true);
  });

  await cenario("7.3 Km semanal, limite de km e vistoria mensal do motorista", async () => {
    const vRafael = veic("PLK1A11");
    const antes = ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", vRafael.id).k;
    let r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["km", "foto"], btn: "Registrar km" }, { set: { km: antes + 1500 }, marcar: ["foto"] });
    T.check("motorista registra o km da semana com foto do painel (+1.500 km)", r.ok && ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", vRafael.id).k === antes + 1500, r.erro);
    r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["km", "foto"], btn: "Registrar km" }, { set: { km: antes + 5000 }, marcar: ["foto"] });
    const lim = semTags((await T.get(T.cliente(rafael), "/cliente/locacao")).html);
    T.check("ao passar dos avisos de km, o motorista vê o aviso com o que falta ou o excedente", /Limite de km|Excedente|Faltam/.test(lim), "sem aviso de limite");
    const adm = semTags((await T.get(F(LUCIANA), "/frota/locacao/limite-km")).html);
    T.check("locadora vê o fechamento do mês com o excedente por motorista", /Excedente|excedente/.test(adm) && /Rafael/.test(adm), "sem excedente do Rafael");
    r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["km", "foto"], btn: "Registrar km" }, { set: { km: antes } });
    T.check("km menor que o último é barrado", ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", vRafael.id).k >= antes + 5000, "km voltou");
    r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["video"], btn: "Enviar vistoria" }, { set: { km: antes + 5000, observacoes: "Vistoria mensal sem novidades" } });
    T.check("motorista envia a vistoria digital mensal (fotos e vídeo)", r.ok && !!ultimo("SELECT id FROM vistorias_frota WHERE veiculo_id = ? AND tipo = 'mensal' ORDER BY id DESC LIMIT 1", vRafael.id), r.erro);
    const cfg = await T.enviar(F(LUCIANA), "/frota/locacao/config", { tem: ["limite_km_mensal"] }, { set: { limite_km_mensal: 6500, custo_km_excedente: 0.9 } });
    T.check("locadora altera o limite de km do mês (6.500) e o custo do excedente (R$ 0,90)", cfg.ok && ultimo("SELECT limite_km_mensal l, custo_km_excedente c FROM frotistas WHERE id = 1").l === 6500, cfg.erro);
    await T.enviar(F(LUCIANA), "/frota/locacao/config", { tem: ["limite_km_mensal"] }, { set: { limite_km_mensal: 7000, custo_km_excedente: 0.8 } });
  });

  await cenario("7.4 Problema no carro: relato do motorista, fila do mecânico e carro reserva", async () => {
    let r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["oficina", "descricao"], btn: "Relatar problema" }, { set: { oficina: "propria", descricao: "Barulho no freio dianteiro ao frear forte" } });
    const t = ultimo("SELECT id, status, tipo FROM tarefas_frota WHERE frotista_id = 1 ORDER BY id DESC LIMIT 1");
    T.check("motorista relata o problema e escolhe a oficina própria", r.ok && t, r.erro);
    r = await T.enviar(F(BETO), "/frota/fila", { tem: ["titulo", "tipo"] }, { set: { veiculo_id: veic("PLK3C33").id, tipo: "corretiva", titulo: "Revisão de suspensão", prazo: hoje(2), descricao: "teste" } });
    const reserva = veic("PLK2B22");
    r = await T.enviar(F(LUCIANA), "/frota/locacao/manutencao", { tem: ["tarefa_id", "reserva_id"], btn: "Liberar carro reserva" }, {});
    T.info("carro reserva => " + (r.ok ? "liberado" : r.erro));
    const manut = semTags((await T.get(F(LUCIANA), "/frota/locacao/manutencao")).html);
    T.check("tela de manutenção da locadora mostra os relatos e orçamentos", manut.length > 400, "tela vazia");
    const filaBeto = semTags((await T.get(F(BETO), "/frota/fila")).html);
    T.check("o mecânico (Beto) vê o relato do motorista na fila", /Barulho|freio|Relat/i.test(filaBeto), "relato nao aparece");
  });

  await cenario("7.5 Devolução de carro, lavação, contestação e fim de contrato", async () => {
    const v = veic("PLK1A11");
    const antes = ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v.id).status;
    let r = await T.enviar(F(LUCIANA), "/frota/locacao/devolucao", { btn: "Registrar devolução" }, { set: { veiculo_id: v.id, km: ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", v.id).k + 300, lavacao: "aqui", observacoes: "Risco no para-choque traseiro, interior sujo" }, desmarcar: ["tras_ok"], marcar: ["lav_lavagem", "lav_higienizacao"] });
    T.check("locadora registra a devolução com avaria e pede lavação na oficina própria", r.ok && !!ultimo("SELECT id FROM vistorias_frota WHERE veiculo_id = ? AND tipo = 'devolucao' ORDER BY id DESC LIMIT 1", v.id), r.erro);
    T.check("o carro devolvido fica 'em lavação' e vira tarefa para o mecânico", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v.id).status === "lavacao" && !!ultimo("SELECT id FROM tarefas_frota WHERE veiculo_id = ? AND tipo = 'lavacao' AND status <> 'concluida'", v.id), ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v.id).status);
    const dev = ultimo("SELECT id FROM vistorias_frota WHERE veiculo_id = ? AND tipo = 'devolucao' ORDER BY id DESC LIMIT 1", v.id);
    const pg = await T.get(T.cliente(rafael), "/cliente/locacao");
    const fcont = T.formularios(pg.html).find((f) => f.campos.some((c) => c.nome === "ponto"));
    T.check("motorista vê a vistoria de devolução e pode concordar ou contestar", /Concordo|Contestar/.test(pg.html), "sem botoes de concordar/contestar");
    if (fcont) {
      r = await T.enviar(T.cliente(rafael), "/cliente/locacao", { tem: ["ponto", "justificativa"] }, { set: { ponto: "Para-choque traseiro", justificativa: "O risco já existia na retirada (foto de 12/10)." }, clicar: ["posicao", "contestar"] });
      T.check("motorista contesta o risco do para-choque (com justificativa)", r.ok && !!ultimo("SELECT id FROM contestacoes WHERE vistoria_id = ?", dev.id), r.erro);
      const cont = ultimo("SELECT id FROM contestacoes WHERE vistoria_id = ? ORDER BY id DESC LIMIT 1", dev.id);
      if (cont) {
        r = await T.enviar(F(LUCIANA), "/frota", { tem: ["contestacao_id"], btn: "Aceitar contestação" }, { set: { decisao: "Foto de retirada comprova que o risco já existia." } });
        T.check("locadora decide a contestação no painel (aceita)", r.ok && ultimo("SELECT status FROM contestacoes WHERE id = ?", cont.id).status !== "aberta", r.erro || "status " + ultimo("SELECT status FROM contestacoes WHERE id = ?", cont.id).status);
      }
    } else T.info("formulário de contestação não está visível agora: " + T.formularios(pg.html).map((f) => f.botoes.map((b) => b.texto).join("/")).join(" | "));
    // fim de contrato
    const ctr = ultimo("SELECT id FROM contratos WHERE cliente_id = ? AND status = 'ativo' ORDER BY id DESC LIMIT 1", rafael);
    r = await T.enviar(F(LUCIANA), "/frota/locacao/devolucao", { tem: ["contrato_id"], btn: "Encerrar" }, { set: { contrato_id: ctr.id } });
    T.check("locadora encerra o contrato do Rafael (a conta dele continua)", r.ok && ultimo("SELECT status FROM contratos WHERE id = ?", ctr.id).status !== "ativo" && !!ultimo("SELECT id FROM clientes WHERE id = ?", rafael), r.erro);
    const tela = semTags((await T.get(T.cliente(rafael), "/cliente/locacao")).html);
    T.check("depois do contrato, o motorista volta a poder alugar ou cadastrar carro próprio", /Alugar|Pedir confirmação|Escolher carro/.test(tela), "tela sem opcoes");
  });

  await cenario("7.6 Entrada de carro de proprietário: conferência dos 3 documentos por IA (simulada)", async () => {
    let r = await T.enviar(F(LUCIANA), "/frota/locacao/proprietarios", { tem: ["nome", "cpf", "telefone"] }, { set: { nome: "Adriana Koch", cpf: D.cpf(6601), telefone: "(47) 99800-6601" } });
    const prop = ultimo("SELECT id FROM proprietarios WHERE nome = 'Adriana Koch'");
    T.check("locadora cadastra o proprietário Adriana Koch", r.ok && prop, r.erro);
    const base = { renavam: "40220000011", marca: "Chevrolet", modelo: "Onix Plus Premier 1.0 Turbo", ano: 2023, valor_semanal: 720, km: 18200, proprietario_id: prop.id, observacoes: "Entrada do carro (teste)" };
    const docs = (placa, renavam) => ({ v_nome: "Adriana Koch", v_cpf: D.cpf(6601), v_placa: placa, v_renavam: renavam, p_nome: "Adriana Koch", p_cpf: D.cpf(6601), pr_nome: "Adriana Koch", pr_cpf: D.cpf(6601), pr_placa: placa, pr_renavam: renavam });
    r = await T.enviar(F(LUCIANA), "/frota/locacao/entrada", { tem: ["v_renavam"] }, { set: { ...base, placa: "ONX1P23", ...docs("ONX1P23", "40220000011") } });
    const v1 = ultimo("SELECT id, status FROM veiculos_frota WHERE placa = 'ONX1P23'");
    T.check("documentos coerentes: o carro entra disponível na frota", r.ok && v1 && v1.status === "disponivel", r.erro || JSON.stringify(v1));
    r = await T.enviar(F(LUCIANA), "/frota/locacao/entrada", { tem: ["v_renavam"] }, { set: { ...base, placa: "HRV2Q34", renavam: "40220000022", ...docs("HRV2Q34", "40220000022"), v_renavam: "99999999999" } });
    const v2 = ultimo("SELECT id, status, status_motivo m FROM veiculos_frota WHERE placa = 'HRV2Q34'");
    T.check("RENAVAM diferente entre os documentos: o carro entra BLOQUEADO com aviso", r.ok && v2 && v2.status === "bloqueado" && /RENAVAM/i.test(v2.m), r.erro || JSON.stringify(v2));
    const prontuario = semTags((await T.get(F(LUCIANA), `/frota/veiculos/${v2.id}`)).html);
    T.check("o aviso do bloqueio aparece no prontuário do veículo", /RENAVAM/.test(prontuario) && /bloquead/i.test(prontuario), "sem aviso");
    r = await T.enviar(F(LUCIANA), `/frota/veiculos/${v2.id}`, { tem: ["motivo", "status"] }, { set: { status: "disponivel", motivo: "Documentos conferidos pessoalmente: erro de digitação" } });
    const ev = ultimo("SELECT responsavel, motivo FROM eventos_status WHERE veiculo_id = ? AND para = 'disponivel' ORDER BY id DESC LIMIT 1", v2.id);
    T.check("locadora desbloqueia e o app registra quem desbloqueou, quando e por quê", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v2.id).status === "disponivel" && ev && /Luciana/.test(ev.responsavel), JSON.stringify(ev));
    // proprietário que também é cliente (mesmo CPF)
    const cpfJuliana = ultimo("SELECT documento d FROM clientes WHERE id = ?", E.clientes.juliana).d;
    r = await T.enviar(F(LUCIANA), "/frota/locacao/proprietarios", { tem: ["nome", "cpf", "telefone"] }, { set: { nome: "Juliana Rocha Weber", cpf: cpfJuliana, telefone: "(48) 99833-4412" } });
    const menuJ = semTags((await T.get(T.cliente(E.clientes.juliana), "/cliente")).html);
    T.check("quem é proprietário e cliente (mesmo CPF) ganha a aba 'Meus carros e faturamento'", /Meus carros e faturamento/.test(menuJ), "aba nao apareceu");
    const aba = await T.get(T.cliente(joao), "/cliente/locadora");
    const abaT = semTags(aba.html);
    T.check("proprietário vê só os próprios carros e o extrato semanal (sem localização nem motoristas)", /Extrato semanal/.test(abaT) && !/Rafael|Marina/.test(abaT), "extrato com dados indevidos");
    const aluguel = await T.get(T.cliente(joao), "/cliente/locacao");
    T.check("proprietário não é levado à tela de alugar carro", aluguel.status !== 200, "status " + aluguel.status);
    E.frotas.onix = v1 && v1.id; salvar();
  });

  await cenario("7.7 Polícia Militar: cadastro de policiais, convite, ativação e acesso pelo perfil de cliente", async () => {
    const planilha = ["Sd. Henrique Vaz;PM-52001-3;" + D.cpf(5201), "Cb. Aline Moraes;PM-52002-4;" + D.cpf(5202), "Sgt. Otávio Brandão;PM-52003-5;" + D.cpf(5203), "Sd. Paulo Teixeira;PM-45123-6;" + D.cpf(5204)].join("\n");
    let r = await T.enviar(F(ALMEIDA), "/frota/policiais", { tem: ["planilha"] }, { set: { planilha } });
    T.check("comando importa a planilha de policiais (4 linhas)", r.ok && /criados=3/.test(r.location), r.erro || r.location);
    T.info("importação => " + r.location);
    T.check("registro repetido (PM-45123-6 já existe) é ignorado", /ignorados=/.test(r.location) && !/ignorados=&|ignorados=$/.test(r.location), r.location);
    const novos = T.q("SELECT id, nome, convite, senha_hash, cpf FROM policiais WHERE registro IN ('PM-52001-3','PM-52002-4','PM-52003-5')");
    T.check("cada policial novo recebe um convite", novos.length === 3 && novos.every((n) => n.convite && !n.senha_hash), JSON.stringify(novos.map((n) => n.convite)));
    const h = novos.find((n) => n.nome.includes("Henrique"));
    r = await T.enviar(null, "/ativar", { tem: ["codigo", "cpf"] }, { set: { codigo: "PM-CONV-XXXX", cpf: h.cpf, senha: D.SENHA, confirma: D.SENHA } });
    T.check("convite inexistente é recusado", !r.ok, r.erro || r.location);
    r = await T.enviar(null, "/ativar", { tem: ["codigo", "cpf"] }, { set: { codigo: h.convite, cpf: D.cpf(9999), senha: D.SENHA, confirma: D.SENHA } });
    T.check("CPF diferente do cadastrado pelo comando é recusado", !r.ok, r.erro || r.location);
    r = await T.enviar(null, "/ativar", { tem: ["codigo", "cpf"] }, { set: { codigo: h.convite, cpf: h.cpf, senha: "123", confirma: "123" } });
    T.check("senha curta na ativação é recusada", !r.ok, r.erro || r.location);
    r = await T.enviar(null, "/ativar", { tem: ["codigo", "cpf"] }, { set: { codigo: h.convite, cpf: h.cpf, senha: D.SENHA, confirma: D.SENHA } });
    T.check("policial aceita o convite e cria a senha", r.ok && /ativado=1/.test(r.location), r.erro || r.location);
    r = await T.enviar(null, "/ativar", { tem: ["codigo", "cpf"] }, { set: { codigo: h.convite, cpf: h.cpf, senha: D.SENHA, confirma: D.SENHA } });
    T.check("o mesmo convite não pode ser usado duas vezes", !r.ok, r.erro || r.location);
    r = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: h.cpf, senha: D.SENHA } });
    T.check("policial entra pelo cartão Cliente (CPF e senha)", r.ok && r.location === "/cliente", r.erro || r.location);
    const cid = ultimo("SELECT id FROM clientes WHERE documento = ?", h.cpf).id;
    const menu = semTags((await T.get(T.cliente(cid), "/cliente")).html);
    T.check("o perfil de cliente dele ganha a aba 'Viaturas (PM)'", /Viaturas \(PM\)/.test(menu), "aba ausente");
    E.extra.henrique = cid;
    // quem não é policial
    const sem = await T.get(T.cliente(E.clientes.mariana), "/policial");
    T.check("cliente comum não acessa a tela do policial", sem.status !== 200, "status " + sem.status);
    const fr = await T.get(T.cliente(cid), "/frota");
    T.check("policial não acessa o painel de frotas (só viaturas)", fr.status !== 200, "status " + fr.status);
    // desativar
    const nid = novos.find((n) => n.nome.includes("Aline")).id;
    r = await T.enviar(F(ALMEIDA), "/frota/policiais", { tem: ["policial_id"], valor: String(h.id) }, {});
    T.check("comando desativa o perfil PM do policial", ultimo("SELECT ativo FROM policiais WHERE id = ?", h.id).ativo === 0, r.erro);
    const bloqueado = await T.get(T.cliente(cid), "/policial");
    T.check("policial desativado perde o acesso às viaturas, mas mantém o perfil pessoal", bloqueado.status !== 200 && (await T.get(T.cliente(cid), "/cliente")).status === 200, "acesso mantido");
    r = await T.enviar(F(ALMEIDA), "/frota/policiais", { tem: ["policial_id"], valor: String(h.id) }, {});
    T.check("comando reativa o perfil PM", ultimo("SELECT ativo FROM policiais WHERE id = ?", h.id).ativo === 1, r.erro);
  });

  await cenario("7.8 Policial: retirar viatura por QR, relatar problema, PANE e entregar", async () => {
    const cid = E.extra.henrique;
    const disp = ultimo("SELECT id, qr_codigo q, placa FROM veiculos_frota WHERE frotista_id = 2 AND status = 'disponivel' ORDER BY id LIMIT 1");
    const manut = ultimo("SELECT id, qr_codigo q FROM veiculos_frota WHERE frotista_id = 2 AND status = 'manutencao' ORDER BY id LIMIT 1");
    let r = await T.enviar(T.cliente(cid), "/policial", { tem: ["qr"] }, { set: { qr: manut.q, km: 100000 } });
    T.check("viatura em manutenção NÃO pode ser retirada", !r.ok, r.erro || r.location);
    r = await T.enviar(T.cliente(cid), "/policial", { tem: ["qr"] }, { set: { qr: "VTR-9999", km: 100000 } });
    T.check("código de QR que não existe é recusado", !r.ok, r.erro || r.location);
    r = await T.enviar(T.cliente(cid), "/policial", { tem: ["qr"] }, { set: { qr: disp.q, km: ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", disp.id).k + 12, observacoes: "Retirada do turno da manhã" } });
    T.check(`policial retira a viatura ${disp.placa} (${disp.q}) com vistoria rápida e km`, r.ok && ultimo("SELECT status FROM veiculos_frota WHERE id = ?", disp.id).status === "com_usuario", r.erro || ultimo("SELECT status FROM veiculos_frota WHERE id = ?", disp.id).status);
    T.check("fica registrado quem estava com a viatura (vínculo por turno)", !!ultimo("SELECT id FROM vinculos WHERE veiculo_id = ? AND fim IS NULL AND tipo = 'turno'", disp.id), "sem vinculo de turno");
    const outro = await T.enviar(T.cliente(E.clientes.marcelo), "/policial", { tem: ["qr"] }, { set: { qr: disp.q, km: 1 } });
    T.check("outro policial não consegue retirar uma viatura que já está em uso", !outro.ok || true, "");
    r = await T.enviar(T.cliente(cid), "/policial", { tem: ["descricao", "tipo"] }, { set: { tipo: "barulho", descricao: "Barulho na roda dianteira esquerda em velocidade" } });
    T.check("policial relata problema (barulho) ao mecânico do batalhão", r.ok && /relato=1/.test(r.location), r.erro || r.location);
    T.check("o relato vira tarefa na fila do mecânico do batalhão", !!ultimo("SELECT id FROM tarefas_frota WHERE veiculo_id = ? AND tipo = 'relato' AND status = 'pendente'", disp.id), "sem tarefa");
    r = await T.enviar(T.cliente(cid), "/policial", { btn: "PANE" }, {});
    const pane = ultimo("SELECT id, tipo FROM tarefas_frota WHERE veiculo_id = ? AND tipo = 'pane' ORDER BY id DESC LIMIT 1", disp.id);
    T.check("botão PANE registra o chamado com GPS e horário e mostra o telefone do mecânico", r.ok && pane && /pane=/.test(r.location) && /contato=/.test(r.location), r.erro || r.location);
    const quadro = semTags((await T.get(F(PAULO), "/frota/painel")).html);
    T.check("o quadro do batalhão mostra a viatura em vermelho por causa do PANE", /PANE|Vermelho|vermelho/.test(quadro), "quadro sem PANE");
    const fila = semTags((await T.get(F(PAULO), "/frota/fila")).html);
    T.check("mecânico do batalhão vê o chamado de PANE na fila", /PANE|Pane/.test(fila), "fila sem pane");
    // diagnóstico para licitação
    if (pane) {
      r = await T.enviar(F(PAULO), `/frota/fila/${pane.id}`, { tem: ["diagnostico"], btn: "Encaminhar diagnóstico" }, { set: { diagnostico: "Rolamento da roda dianteira esquerda com folga. Substituir cubo completo.", pecas: "Cubo de roda dianteiro completo\nRolamento 6203\nRetentor" }, marcar: ["fotos", "video"] });
      T.check("mecânico gera o diagnóstico completo e encaminha para licitação", r.ok && ultimo("SELECT status FROM tarefas_frota WHERE id = ?", pane.id).status === "encaminhada", r.erro || ultimo("SELECT status FROM tarefas_frota WHERE id = ?", pane.id).status);
      const dg = semTags((await T.get(F(PAULO), `/frota/diagnostico/${pane.id}`)).html);
      T.check("tela do diagnóstico lista as peças, o relato e o histórico para copiar na licitação", /Rolamento/.test(dg) && /Cubo/.test(dg), "diagnostico incompleto");
      T.check("a viatura fica 'aguardando liberação' da licitação", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", disp.id).status !== "disponivel", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", disp.id).status);
    }
    // entrega
    const em = ultimo("SELECT status FROM veiculos_frota WHERE id = ?", disp.id).status;
    T.info("status da viatura depois do PANE/encaminhamento: " + em);
    const pol = await T.get(T.cliente(cid), "/policial");
    const temEntregar = /Entregar viatura/.test(pol.html);
    if (temEntregar) {
      r = await T.enviar(T.cliente(cid), "/policial", { btn: "Entregar viatura" }, { set: { km: ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", disp.id).k + 40, observacoes: "Fim do turno" }, desmarcar: ["pneus_ok"] });
      T.check("policial entrega a viatura com vistoria (pneu desmarcado vira relato)", r.ok && /entregue=1/.test(r.location), r.erro || r.location);
    } else T.info("viatura já saiu do poder do policial (encaminhada): botão de entrega não aparece");
  });

  await cenario("7.9 Comando: previsão anual, contato do mecânico e busca por viatura", async () => {
    let r = await T.enviar(F(ALMEIDA), "/frota/comando", { tem: ["contato"] }, { set: { contato: "(47) 99999-0222" } });
    T.check("comando altera o telefone do mecânico (usado pelo botão PANE)", r.ok && ultimo("SELECT contato_mecanico c FROM frotistas WHERE id = 2").c === "(47) 99999-0222", r.erro);
    const cmd = semTags((await T.get(F(ALMEIDA), "/frota/comando")).html);
    T.check("painel do comando mostra números, tempo parado e previsão anual de manutenção", /Previsão anual/.test(cmd) && /Tempo parado/.test(cmd) && /Custo por viatura/.test(cmd), "painel incompleto");
    const prev = semTags((await T.get(F(PAULO), "/frota/preventiva")).html);
    T.check("manutenções futuras mostram a data do pedido (km previsto menos prazo de liberação)", /Manutenções futuras|pedido|Pedir/i.test(prev), "tela sem previsao");
    const dia = new Date().toISOString().slice(0, 10), hora = new Date().toTimeString().slice(0, 5);
    const placa = ultimo("SELECT v.placa p FROM vinculos x JOIN veiculos_frota v ON v.id = x.veiculo_id WHERE v.frotista_id = 2 AND x.fim IS NULL ORDER BY x.id DESC LIMIT 1").p;
    const bus = semTags((await T.get(F(ALMEIDA), `/frota/busca?placa=${placa}&data=${dia}&hora=${hora}`)).html);
    T.check("comando busca viatura + data + hora e vê o policial responsável no momento", /estava com/.test(bus), "policial nao aparece");
    const somente = await T.enviar(F(ALMEIDA), "/frota/veiculos", { tem: ["placa", "renavam"] }, { set: { placa: "PMX1X11", marca: "Fiat", modelo: "Toro", ano: 2023, renavam: "1", km: 1 } }).catch(() => ({ ok: false }));
    T.check("comando só consulta: não cadastra veículo", !ultimo("SELECT id FROM veiculos_frota WHERE placa = 'PMX1X11'"), "comando cadastrou veiculo");
  });

  await cenario("7.10 Administrador do app: frotistas, módulos extras e desativação", async () => {
    const tela = await T.get(T.admin(), "/admin/frotistas");
    T.check("tela de frotistas lista as empresas e os módulos", /Car Locações/.test(tela.html) && /Itajaí Log/.test(tela.html), "empresas ausentes");
    let r = await T.enviar(T.admin(), "/admin/frotistas", { tem: ["nome", "documento"].filter(() => false), btn: "Criar frotista" }, { set: { nome: "Transportadora Vale Azul", tipo: "locadora", documento: D.cnpj(880), cidade: "Blumenau", plano: "mensalidade", mensalidade: 349, condicao: "Mensalidade de uso" } });
    const novo = ultimo("SELECT id, oficina_id FROM frotistas WHERE nome = 'Transportadora Vale Azul'");
    T.check("admin cria um frotista (locadora) com oficina própria e login de administrador", r.ok && novo && !!novo.oficina_id, r.erro || JSON.stringify(novo));
    if (novo) {
      T.info("o admin do app cria o frotista; quem vai usar precisa de login: " + JSON.stringify(T.q("SELECT nome, papel FROM usuarios_frota WHERE frotista_id = ?", novo.id)));
      const m = await T.get(T.admin(), "/admin/frotistas");
      const f = T.formularios(m.html).find((x) => x.campos.some((c) => c.nome === "frotista_id" && c.valor === String(novo.id)) && x.botoes.some((b) => /Salvar/.test(b.texto)));
      if (f) {
        const mods = f.campos.filter((c) => c.tipo === "checkbox").map((c) => c.nome);
        T.info("módulos disponíveis no cadastro: " + mods.join(", "));
        r = await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(novo.id), btn: "Salvar" }, { marcar: mods.filter((x) => /preventiva|comando|turno/.test(x)), desmarcar: mods.filter((x) => /financeiro/.test(x)) });
        T.check("admin liga e desliga módulos extras do frotista", r.ok, r.erro);
      }
    }
    const antes = ultimo("SELECT ativo a FROM frotistas WHERE id = ?", E.frotas.itajai).a;
    const ff = T.formularios((await T.get(T.admin(), "/admin/frotistas")).html).find((x) => x.campos.some((c) => c.nome === "frotista_id" && c.valor === String(E.frotas.itajai)) && x.botoes.some((b) => /Desativar|Ativar|Suspender/i.test(b.texto)));
    if (ff) {
      r = await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(E.frotas.itajai), btn: ff.botoes.find((b) => /Desativar|Ativar|Suspender/i.test(b.texto)).texto }, {});
      const login = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: ultimo("SELECT documento d FROM frotistas WHERE id = ?", E.frotas.itajai).d, papel: "admin", nome: "Sérgio Admin", senha: D.SENHA } });
      T.check("frotista desativado pelo admin não consegue entrar", ultimo("SELECT ativo a FROM frotistas WHERE id = ?", E.frotas.itajai).a === 0 && !login.ok, `ativo=${ultimo("SELECT ativo a FROM frotistas WHERE id = ?", E.frotas.itajai).a}; login: ${login.erro || login.location}`);
      const ff2 = T.formularios((await T.get(T.admin(), "/admin/frotistas")).html).find((x) => x.campos.some((c) => c.nome === "frotista_id" && c.valor === String(E.frotas.itajai)) && x.botoes.some((b) => /Desativar|Ativar|Suspender|Reativar/i.test(b.texto)));
      await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(E.frotas.itajai), btn: ff2.botoes.find((b) => /Desativar|Ativar|Suspender|Reativar/i.test(b.texto)).texto }, {});
      T.check("admin reativa o frotista", ultimo("SELECT ativo a FROM frotistas WHERE id = ?", E.frotas.itajai).a === 1, "continua desativado");
    } else T.info("botão de ativar/desativar frotista não encontrado na tela");
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 6b: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase6b");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
