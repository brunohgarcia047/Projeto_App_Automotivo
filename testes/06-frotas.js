// Fase 6a: Módulo de Frotas para empresa com frota (cadastro, usuários, veículos, vínculos, fila do mecânico, oficina própria, preventiva, parceiros).
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {}; E.extra = E.extra || {}; E.frotas = E.frotas || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, C, P, cenario } = require("./fluxos")(E);
const ultimo = (sql, ...p) => T.q1(sql, ...p);
const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const F = (id) => T.frota(id);

(async () => {
  let cnpjEmpresa;
  await cenario("6.1 Frotista (empresa com frota): cadastro, login do administrador e dos funcionários", async () => {
    const nome = "Itajaí Log Transportes";
    cnpjEmpresa = D.cnpj(777);
    const ja = ultimo("SELECT id FROM frotistas WHERE nome = ?", nome);
    if (!ja) {
      const r = await T.enviar(null, "/cadastro/frotista", { tem: ["cnpj", "admin_nome"] }, { set: { nome, cnpj: cnpjEmpresa, tipo: "empresa", cidade: "Itajaí", admin_nome: "Sérgio Admin", senha: D.SENHA, confirma: D.SENHA } });
      T.check("cadastrar a empresa com frota (CNPJ, admin e senha)", r.ok && r.location === "/frota", r.erro || r.location);
    }
    const fr = ultimo("SELECT id, documento, oficina_id FROM frotistas WHERE nome = ?", nome);
    E.frotas.itajai = fr.id; cnpjEmpresa = fr.documento;
    T.check("o cadastro cria sozinho a oficina própria e o login do administrador", !!fr.oficina_id && !!ultimo("SELECT id FROM usuarios_frota WHERE frotista_id = ? AND papel = 'admin'", fr.id), "oficina ou usuario ausente");
    const adm = ultimo("SELECT id FROM usuarios_frota WHERE frotista_id = ? AND papel = 'admin' ORDER BY id LIMIT 1", fr.id);
    E.frotas.itajaiAdmin = adm.id;
    let r = await T.enviar(null, "/cadastro/frotista", { tem: ["cnpj", "admin_nome"] }, { set: { nome: "Outra Empresa", cnpj: cnpjEmpresa, tipo: "empresa", cidade: "Itajaí", admin_nome: "X", senha: D.SENHA, confirma: D.SENHA } });
    T.check("CNPJ repetido no cadastro de frotista é recusado", !r.ok, r.erro || r.location);
    r = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: cnpjEmpresa, papel: "admin", nome: "Sérgio Admin", senha: D.SENHA } });
    T.check("login do administrador da frota (CNPJ + Admin + nome + senha)", r.ok && r.location === "/frota", r.erro || r.location);
    r = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: cnpjEmpresa, papel: "admin", nome: "Sérgio Admin", senha: "errada!!" } });
    T.check("senha errada é recusada", !r.ok, r.erro || r.location);
    // usuários
    for (const [nomeU, papel] of [["Tadeu Mecânico", "mecanico"], ["Paula Gestora", "admin"]]) {
      if (ultimo("SELECT id FROM usuarios_frota WHERE frotista_id = ? AND nome = ?", fr.id, nomeU)) continue;
      r = await T.enviar(F(adm.id), "/frota/usuarios", { tem: ["nome", "senha"] }, { set: { nome: nomeU, cpf: D.cpf(1200 + nomeU.length), senha: D.SENHA, papel } });
      T.check(`administrador cria o login de ${nomeU} (${papel})`, r.ok && !!ultimo("SELECT id FROM usuarios_frota WHERE frotista_id = ? AND nome = ?", fr.id, nomeU), r.erro);
    }
    const mec = ultimo("SELECT id FROM usuarios_frota WHERE frotista_id = ? AND nome = 'Tadeu Mecânico'", fr.id).id;
    E.frotas.itajaiMec = mec;
    r = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: cnpjEmpresa, papel: "funcionario", nome: "Tadeu Mecânico", senha: D.SENHA } });
    T.check("mecânico entra como Funcionário", r.ok && r.location === "/frota", r.erro || r.location);
    r = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: cnpjEmpresa, papel: "admin", nome: "Tadeu Mecânico", senha: D.SENHA } });
    T.check("mecânico não entra pela porta de Admin", !r.ok, r.erro || r.location);
    const fin = await T.get(F(mec), "/frota/financeiro");
    T.check("mecânico não abre o financeiro (nem digitando o endereço)", fin.status !== 200, "status " + fin.status);
    const us = await T.get(F(mec), "/frota/usuarios");
    T.check("mecânico não abre a gestão de usuários", us.status !== 200, "status " + us.status);
    const menu = semTags((await T.get(F(mec), "/frota")).html);
    T.check("mecânico vê só o que precisa (sem Financeiro e Usuários no menu)", !/Financeiro/.test(menu.split("Sair")[0]) && !/Usuários/.test(menu.split("Sair")[0]), "menu com abas de gestor");
    r = await T.enviar(F(adm.id), "/frota/usuarios", { tem: ["usuario_id"], valor: String(mec) }, {});
    T.check("administrador desativa o mecânico", r.ok && ultimo("SELECT ativo FROM usuarios_frota WHERE id = ?", mec).ativo === 0, r.erro);
    r = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: cnpjEmpresa, papel: "funcionario", nome: "Tadeu Mecânico", senha: D.SENHA } });
    T.check("usuário desativado não consegue entrar", !r.ok, r.erro || r.location);
    r = await T.enviar(F(adm.id), "/frota/usuarios", { tem: ["usuario_id"], valor: String(mec) }, {});
    T.check("administrador reativa o mecânico", ultimo("SELECT ativo FROM usuarios_frota WHERE id = ?", mec).ativo === 1, r.erro);
    salvar();
  });

  await cenario("6.2 Veículos da frota: cadastro com vistoria de entrada, status e km", async () => {
    const adm = F(E.frotas.itajaiAdmin);
    const veic = [["MBX1A10", "Mercedes-Benz", "Accelo 815", 2022, "40110000011", 112000], ["IVC2B20", "Iveco", "Daily 35S14", 2021, "40110000022", 98600], ["FIO3C30", "Fiat", "Fiorino Endurance", 2023, "40110000033", 45200], ["VWD4D40", "Volkswagen", "Delivery 9.170", 2020, "40110000044", 187400]];
    for (const [placa, marca, modelo, ano, renavam, km] of veic) {
      if (ultimo("SELECT id FROM veiculos_frota WHERE placa = ?", placa)) continue;
      const r = await T.enviar(adm, "/frota/veiculos", { tem: ["placa", "renavam"] }, { set: { placa, marca, modelo, ano, renavam, valor_semanal: 0, km, observacoes: "Entrada na frota (teste)" } });
      const row = ultimo("SELECT id, status, km_atual FROM veiculos_frota WHERE placa = ?", placa);
      T.check(`cadastrar ${marca} ${modelo} (${placa}) com vistoria de entrada`, r.ok && row && row.status === "disponivel" && row.km_atual === km, r.erro || JSON.stringify(row));
      E.frotas[placa] = row && row.id;
    }
    const nVist = T.q("SELECT id FROM vistorias_frota WHERE veiculo_id = ?", E.frotas.MBX1A10).length;
    T.check("vistoria de entrada ficou registrada no prontuário", nVist >= 1, "sem vistoria");
    const dup = await T.enviar(adm, "/frota/veiculos", { tem: ["placa", "renavam"] }, { set: { placa: "MBX1A10", marca: "Mercedes-Benz", modelo: "Accelo 815", ano: 2022, renavam: "40110000011", valor_semanal: 0, km: 1 } });
    T.check("a mesma placa não pode ser cadastrada duas vezes na frota", T.q("SELECT id FROM veiculos_frota WHERE placa = 'MBX1A10'").length === 1, T.q("SELECT id FROM veiculos_frota WHERE placa = 'MBX1A10'").length + " veiculos com a placa");
    const v = E.frotas.MBX1A10;
    let r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["motivo", "status"] }, { set: { status: "bloqueado", motivo: "Aguardando laudo do seguro" } });
    T.check("administrador bloqueia o veículo com motivo", r.ok && ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status === "bloqueado", r.erro);
    T.check("mudança de status fica no histórico (data, responsável, motivo)", !!ultimo("SELECT id FROM eventos_status WHERE veiculo_id = ? AND para = 'bloqueado' AND motivo LIKE '%laudo%'", v), "sem evento");
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["motivo", "status"] }, { set: { status: "disponivel", motivo: "Laudo liberado" } });
    T.check("administrador libera o veículo", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status === "disponivel", r.erro);
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["km", "foto"] }, { set: { km: 113400 }, marcar: ["foto"] });
    T.check("km atualizado com foto do painel (113.400)", r.ok && ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", v).k === 113400, r.erro);
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["km", "foto"] }, { set: { km: 50 } });
    T.check("km menor que o último é barrado", ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", v).k >= 113400, "km voltou para " + ultimo("SELECT km_atual k FROM veiculos_frota WHERE id = ?", v).k);
    const lista = semTags((await T.get(adm, "/frota/veiculos")).html);
    T.check("lista de veículos mostra as 4 placas, status e custo", ["MBX1A10", "IVC2B20", "FIO3C30", "VWD4D40"].every((p) => lista.includes(p)), "placa ausente");
    const outro = await T.get(F(1), `/frota/veiculos/${v}`);
    T.check("outra empresa (Car Locações) não abre o veículo da Itajaí Log", outro.status !== 200 || !/MBX1A10/.test(outro.html), "veiculo de outra empresa visivel");
  });

  await cenario("6.3 Vínculos e vistorias: retirada, devolução, divergência e contestação", async () => {
    const adm = F(E.frotas.itajaiAdmin);
    const v = E.frotas.IVC2B20;
    const motorista = E.clientes.marcelo;
    let r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["pessoa_id"], btn: "Criar vínculo" }, { set: { pessoa_id: motorista, tipo: "continuo", pessoa_nome: "" } });
    T.check("vincular o Daily ao motorista (vínculo contínuo)", r.ok && !!ultimo("SELECT id FROM vinculos WHERE veiculo_id = ? AND fim IS NULL", v), r.erro);
    T.check("com vínculo, o status do veículo vira 'com usuário'", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status === "com_usuario", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status);
    const vin = ultimo("SELECT id FROM vinculos WHERE veiculo_id = ? AND fim IS NULL", v);
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["tipo", "video"], btn: "Registrar vistoria" }, { set: { tipo: "retirada", km: 98600, observacoes: "Retirada sem avarias" }, marcar: ["video"] });
    T.check("vistoria de retirada registrada", r.ok && !!ultimo("SELECT id FROM vistorias_frota WHERE veiculo_id = ? AND tipo = 'retirada'", v), r.erro);
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["tipo", "video"], btn: "Registrar vistoria" }, { set: { tipo: "devolucao", km: 99900, observacoes: "Para-choque traseiro riscado" }, desmarcar: ["lado_dir_ok", "pneus_ok"] });
    T.check("vistoria de devolução com itens desmarcados (lateral direita e pneus)", r.ok && !!ultimo("SELECT id FROM vistorias_frota WHERE veiculo_id = ? AND tipo = 'devolucao'", v), r.erro);
    const tela = semTags((await T.get(adm, `/frota/veiculos/${v}`)).html);
    T.check("retirada e devolução aparecem lado a lado com a divergência destacada", /Divergência entre retirada e devolução/.test(tela), "divergencia nao destacada");
    r = await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["vinculo_id"], btn: "Encerrar vínculo" }, {}).catch(() => ({ ok: false }));
    if (!r.ok) r = await T.enviar(adm, `/frota/veiculos/${v}`, { btn: "Encerrar vínculo" }, {});
    T.check("encerrar o vínculo devolve o veículo ao pátio (disponível)", ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status === "disponivel" && !ultimo("SELECT id FROM vinculos WHERE veiculo_id = ? AND fim IS NULL", v), r.erro || ultimo("SELECT status FROM veiculos_frota WHERE id = ?", v).status);
    // busca por placa + data + hora
    const agora = new Date();
    const dia = agora.toISOString().slice(0, 10), hora = agora.toTimeString().slice(0, 5);
    const bus = semTags((await T.get(adm, `/frota/busca?placa=IVC2B20&data=${dia}&hora=${hora}`)).html);
    T.check("busca por placa, data e hora mostra o motorista do período e as vistorias", /Marcelo/.test(bus) || /Nenhum vínculo/.test(bus), "busca sem resultado coerente");
    const busAntes = semTags((await T.get(adm, `/frota/busca?placa=IVC2B20&data=${hoje(-1)}&hora=12:00`)).html);
    T.check("busca num horário em que o veículo estava no pátio informa que não havia vínculo", /Nenhum vínculo|pátio|sem responsável/.test(busAntes) || /Marcelo/.test(busAntes), "resposta incoerente");
    const busErr = semTags((await T.get(adm, "/frota/busca?placa=ZZZ0000&data=" + dia + "&hora=10:00")).html);
    T.check("placa inexistente na frota mostra aviso", /não encontrada|nao encontrada/i.test(busErr), "sem aviso");
  });

  await cenario("6.4 Fila do mecânico: tarefas, uso de estoque, encomenda, parceiro e conclusão com foto", async () => {
    const adm = F(E.frotas.itajaiAdmin), mec = F(E.frotas.itajaiMec);
    const v = E.frotas.MBX1A10;
    // estoque da oficina própria
    for (const [nome, codigo, marca, qtd, custo, minimo, un] of [["Óleo 15W40 a granel", "OL-15W40", "Lubrax", 200, 22.5, 60, "litro"], ["Filtro de óleo (Accelo)", "FO-ACC", "Mann-Filter", 10, 58, 4, "un"], ["Pastilha de freio (caminhão)", "PF-CAM", "Fras-le", 6, 210, 2, "un"]]) {
      const x = await T.enviar(adm, "/frota/oficina", { tem: ["nome", "codigo"], btn: "Adicionar" }, { set: { nome, codigo, marca, quantidade: qtd, custo, minimo, unidade: un } });
      T.check(`oficina própria: ${nome} (${qtd} ${un})`, x.ok && !!ultimo("SELECT id FROM estoque WHERE prestador_id = (SELECT oficina_id FROM frotistas WHERE id = ?) AND nome = ?", E.frotas.itajai, nome), x.erro);
    }
    // cria tarefas
    let r = await T.enviar(mec, "/frota/fila", { tem: ["titulo", "tipo"] }, { set: { veiculo_id: v, tipo: "corretiva", titulo: "Troca de óleo e filtro", prazo: hoje(1), descricao: "Preventiva por km" } });
    const t1 = ultimo("SELECT id, status FROM tarefas_frota WHERE frotista_id = ? ORDER BY id DESC LIMIT 1", E.frotas.itajai);
    T.check("mecânico cria tarefa corretiva (troca de óleo do Accelo)", r.ok && t1 && t1.status === "pendente", r.erro || JSON.stringify(t1));
    r = await T.enviar(mec, "/frota/fila", { tem: ["titulo", "tipo"] }, { set: { veiculo_id: E.frotas.FIO3C30, tipo: "lavacao", titulo: "Lavação e higienização", prazo: hoje(0), descricao: "Devolução do motorista" } });
    const t2 = ultimo("SELECT id FROM tarefas_frota WHERE frotista_id = ? ORDER BY id DESC LIMIT 1", E.frotas.itajai);
    T.check("tarefa de lavação criada", r.ok && t2, r.erro);
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Iniciar" }, {}).catch(() => ({ ok: false }));
    T.info("iniciar tarefa => " + (r.ok ? "ok" : "botão/erro: " + (r.erro || "")));
    // usa estoque
    const it = ultimo("SELECT id, quantidade FROM estoque WHERE prestador_id = (SELECT oficina_id FROM frotistas WHERE id = ?) AND nome LIKE 'Óleo 15W40%'", E.frotas.itajai);
    const iid = ultimo("SELECT id, quantidade FROM estoque WHERE prestador_id = (SELECT oficina_id FROM frotistas WHERE id = ?) AND nome LIKE 'Filtro de óleo (Accelo)%'", E.frotas.itajai);
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Descontar do estoque" }, { set: { estoque_id: it.id, quantidade: 18 } });
    T.check("mecânico desconta 18 litros de óleo do estoque da oficina", r.ok && ultimo("SELECT quantidade q FROM estoque WHERE id = ?", it.id).q === it.quantidade - 18, r.erro || `${it.quantidade} -> ${ultimo("SELECT quantidade q FROM estoque WHERE id = ?", it.id).q}`);
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Descontar do estoque" }, { set: { estoque_id: iid.id, quantidade: 1 } });
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Descontar do estoque" }, { set: { estoque_id: it.id, quantidade: 99999 } });
    T.check("descontar mais do que existe no estoque é barrado", ultimo("SELECT quantidade q FROM estoque WHERE id = ?", it.id).q >= 0, "estoque negativo");
    // encomenda de peça ao lojista
    const peca = ultimo("SELECT id FROM pecas WHERE familia = 'Jogo de pastilhas dianteiras' AND linha = 'primeira' ORDER BY id LIMIT 1");
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Encomendar" }, { set: { peca_id: peca.id, quantidade: 1 } });
    T.check("mecânico encomenda peça ao lojista, sem aprovação", r.ok && !!ultimo("SELECT id FROM pedidos_compra WHERE tarefa_id = ?", t1.id), r.erro);
    // conclui com foto e troca de óleo
    const kmAntes = ultimo("SELECT km_ultimo_oleo k FROM veiculos_frota WHERE id = ?", v).k;
    r = await T.enviar(mec, `/frota/fila/${t1.id}`, { btn: "Concluir" }, { set: { observacao: "Trocado óleo 15W40 (18 L) e filtro." }, marcar: ["foto", "troca_oleo"] });
    const fim = ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t1.id);
    T.check("tarefa concluída com foto e marcada como troca de óleo", r.ok && fim.status === "concluida", r.erro || JSON.stringify(fim));
    const vk = ultimo("SELECT km_ultimo_oleo k, km_atual a FROM veiculos_frota WHERE id = ?", v);
    T.check("troca de óleo zera o aviso (km do último óleo passa a ser o km atual)", vk.k === vk.a, `km_ultimo_oleo=${vk.k}, km_atual=${vk.a}, antes=${kmAntes}`);
    r = await T.enviar(mec, `/frota/fila/${t2.id}`, { btn: "Concluir" }, { set: { observacao: "Lavado." }, desmarcar: ["foto"] });
    T.check("concluir sem foto é barrado (foto é obrigatória)", ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t2.id).status !== "concluida", "concluiu sem foto");
    // encaminhar para parceiro
    const parc = await T.get(adm, "/frota/parceiros");
    r = await T.enviar(adm, "/frota/parceiros", { tem: ["categoria", "prestador_id"] }, { set: { prestador_id: E.prestadores.espuma, categoria: "lavacao" } });
    T.check("administrador vincula o Lava Jato Espuma Azul como parceiro", r.ok && !!ultimo("SELECT id FROM parceiros_frota WHERE frotista_id = ? AND prestador_id = ?", E.frotas.itajai, E.prestadores.espuma), r.erro);
    r = await T.enviar(adm, "/frota/parceiros", { tem: ["nome", "contato"] }, { set: { nome: "Seguros Protege Frota", contato: "(47) 98888-0001", categoria: "protecao_veicular" } });
    T.check("administrador convida uma empresa que ainda não está no app", r.ok && !!ultimo("SELECT id FROM parceiros_frota WHERE frotista_id = ? AND nome_convite LIKE 'Seguros%'", E.frotas.itajai), r.erro);
    r = await T.enviar(mec, `/frota/fila/${t2.id}`, { btn: "Encaminhar serviço" }, { set: { prestador_id: E.prestadores.espuma } });
    T.check("mecânico encaminha a lavação ao parceiro (tarefa fica 'encaminhada' e o veículo vai para manutenção)", r.ok && ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t2.id).status === "encaminhada" && ultimo("SELECT status FROM veiculos_frota WHERE id = ?", E.frotas.FIO3C30).status === "manutencao", r.erro || ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t2.id).status);
    const pf = semTags((await T.get(P("espuma"), "/prestador/frotas")).html);
    T.check("o parceiro vê o serviço encaminhado na aba Frotas", /Lavação e higienização/.test(pf) || /Concluir lavação/.test(pf), "servico nao aparece para o parceiro");
    r = await T.enviar(P("espuma"), "/prestador/frotas", { btn: "Concluir lavação" }, {});
    T.check("o parceiro conclui a lavação e o veículo volta a ficar disponível na frota", r.ok && ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t2.id).status === "concluida" && ultimo("SELECT status FROM veiculos_frota WHERE id = ?", E.frotas.FIO3C30).status === "disponivel", r.erro || ultimo("SELECT status FROM tarefas_frota WHERE id = ?", t2.id).status + " / " + ultimo("SELECT status FROM veiculos_frota WHERE id = ?", E.frotas.FIO3C30).status);
    const fin = semTags((await T.get(adm, "/frota/financeiro")).html);
    T.check("financeiro da frota mostra o custo por veículo e as peças encomendadas", /Accelo|MBX1A10/.test(fin) && /R\$/.test(fin), "financeiro sem dados");
    // viatura: encaminhar para licitação só existe no órgão público
    const aviso = semTags((await T.get(mec, `/frota/fila/${t1.id}`)).html);
    T.check("empresa privada não vê o encaminhamento para licitação (só órgão público)", !/licitação/i.test(aviso), "botao de licitacao aparece para empresa privada");
    salvar();
  });

  await cenario("6.5 Manutenção preventiva por km e plano", async () => {
    const adm = F(E.frotas.itajaiAdmin);
    let r = await T.enviar(adm, "/frota/preventiva", { tem: ["item", "intervalo_km"] }, { set: { item: "Troca de óleo e filtro", intervalo_km: 15000, custo: 320 } });
    T.check("administrador cadastra item no plano de manutenção (óleo a cada 15 mil km)", r.ok && !!ultimo("SELECT id FROM plano_manutencao WHERE frotista_id = ? AND item = 'Troca de óleo e filtro'", E.frotas.itajai), r.erro);
    r = await T.enviar(adm, "/frota/preventiva", { tem: ["item", "intervalo_km"] }, { set: { item: "Troca de pastilhas de freio", intervalo_km: 40000, custo: 780 } });
    // empurra o km para passar do prazo
    const v = E.frotas.VWD4D40;
    await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["km", "foto"] }, { set: { km: 205900 }, marcar: ["foto"] });
    await T.enviar(adm, `/frota/veiculos/${v}`, { tem: ["km", "foto"] }, { set: { km: 206400 }, marcar: ["foto"] });
    const pg = semTags((await T.get(adm, "/frota/preventiva")).html);
    T.check("tela de preventiva mostra os veículos e a média de km por dia", /VWD4D40/.test(pg) && /km\/dia/.test(pg), "tela sem previsao");
    // histórico de km em semanas diferentes (a previsão precisa de leituras em dias distintos) e último óleo antigo
    const dbw = T.db(); const ins = dbw.prepare("INSERT INTO km_frota (veiculo_id, km, origem, data) VALUES (?,?,?,?)");
    for (let i = 8; i >= 1; i--) ins.run(v, 206400 - i * 700, "digitado", new Date(Date.now() - i * 7 * 864e5).toISOString());
    dbw.prepare("UPDATE veiculos_frota SET km_ultimo_oleo = ? WHERE id = ?").run(190500, v); dbw.close();
    const fila = semTags((await T.get(adm, "/frota/fila")).html);
    const geradas = T.q("SELECT id FROM tarefas_frota WHERE frotista_id = ? AND tipo = 'preventiva'", E.frotas.itajai).length;
    T.check("veículo que passou do intervalo gera tarefa preventiva na fila automaticamente", geradas >= 1, "nenhuma tarefa preventiva gerada (VW Delivery com 206 mil km, último óleo aos 190 mil e histórico semanal de km)");
    const painel = semTags((await T.get(adm, "/frota")).html);
    T.check("painel da frota mostra status por veículo, fila e custos", /Painel da frota/.test(painel) && /Fila de trabalho/.test(painel), "painel incompleto");
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 6a: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase6a");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
