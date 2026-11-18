// Fase 1: cadastros (clientes, veículos, prestadores, funcionários, catálogo e estoque) e logins, incluindo os casos de erro.
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const estado = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, "utf8")) : { clientes: {}, prestadores: {}, veiculos: {}, funcionarios: {} };
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(estado, null, 1));

(async () => {
  // ===================== CLIENTES =====================
  T.secao("1.1 Cadastro de clientes (12 perfis, 1 garagem)");
  let n = 100;
  for (const c of D.CLIENTES) {
    n++;
    const doc = c.garagem ? D.cnpj(c.cnpjIdx) : D.cpf(n);
    c.documento = doc;
    const ja = T.q1("SELECT id FROM clientes WHERE documento = ?", doc);
    if (ja) { estado.clientes[c.chave] = ja.id; T.info(`${c.nome} ja existe (id ${ja.id})`); continue; }
    const r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: c.nome, telefone: c.tel, email: c.email, documento: doc, cidade: c.cidade, senha: D.SENHA, confirma: D.SENHA } });
    const row = T.q1("SELECT id, nome, cidade FROM clientes WHERE documento = ?", doc);
    T.check(`cadastrar ${c.nome}`, r.ok && row && /veiculos\/novo/.test(r.location), r.erro || r.location);
    if (row) estado.clientes[c.chave] = row.id;
  }
  salvar();

  T.secao("1.2 Cadastro de cliente: casos de erro");
  const c0 = D.CLIENTES[0];
  let r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "Duplicado Teste", telefone: "(48) 90000-0000", documento: c0.documento, cidade: "Florianópolis", senha: D.SENHA, confirma: D.SENHA } });
  T.check("CPF repetido é recusado", !r.ok && /ja tem cadastro|já tem cadastro/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "Senha Curta", telefone: "(48) 90000-0001", documento: D.cpf(990), cidade: "Florianópolis", senha: "123", confirma: "123" } });
  T.check("senha com menos de 6 caracteres é recusada", !r.ok && /6 caracteres/.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "Senha Diferente", telefone: "(48) 90000-0002", documento: D.cpf(991), cidade: "Florianópolis", senha: "abc12345", confirma: "abc12346" } });
  T.check("confirmação de senha diferente é recusada", !r.ok && /nao conferem|não conferem/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "Doc Curto", telefone: "(48) 90000-0003", documento: "123", cidade: "Florianópolis", senha: D.SENHA, confirma: D.SENHA } });
  T.check("CPF incompleto é recusado", !r.ok && /CPF/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "", telefone: "", documento: D.cpf(992), cidade: "Florianópolis", senha: D.SENHA, confirma: D.SENHA } });
  T.check("nome e telefone vazios são recusados", !r.ok, r.erro || r.location);
  T.check("nenhum cliente de erro foi gravado", !T.q1("SELECT id FROM clientes WHERE nome IN ('Duplicado Teste','Senha Curta','Senha Diferente','Doc Curto')"));

  T.secao("1.3 Login de cliente (CPF + senha)");
  r = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: c0.documento, senha: D.SENHA } });
  T.check("login com CPF e senha corretos", r.ok && r.location === "/cliente", r.erro || r.location);
  r = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: c0.documento, senha: "senha-errada" } });
  T.check("login com senha errada é recusado", !r.ok && /incorretos/.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: D.cpf(5555), senha: D.SENHA } });
  T.check("login com CPF inexistente é recusado", !r.ok && /incorretos/.test(r.erro), r.erro || r.location);
  const mesmoSemMascara = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: c0.documento.replace(/\D/g, ""), senha: D.SENHA } });
  T.check("login aceita CPF sem pontos e traço", mesmoSemMascara.ok && mesmoSemMascara.location === "/cliente", mesmoSemMascara.erro || mesmoSemMascara.location);

  // ===================== VEÍCULOS =====================
  T.secao("1.4 Veículos dos clientes (modelos do ranking de vendas 2026)");
  for (const c of D.CLIENTES) {
    const id = estado.clientes[c.chave];
    for (const [marca, modelo, ano, km, porte, placa] of c.veiculos) {
      const ja = T.q1("SELECT id FROM veiculos WHERE placa = ?", placa);
      if (ja) { estado.veiculos[placa] = ja.id; continue; }
      const res = await T.enviar(T.cliente(id), "/cliente/veiculos/novo", { tem: ["placa"] }, { set: { placa, marca, modelo, ano, km, porte }, marcar: ["documento"] });
      const row = T.q1("SELECT id, modelo, km_atual FROM veiculos WHERE placa = ?", placa);
      T.check(`${c.chave}: ${marca} ${modelo} ${ano}`, res.ok && row && row.km_atual === km, res.erro || JSON.stringify(row));
      if (row) estado.veiculos[placa] = row.id;
    }
  }
  salvar();
  let rv = await T.enviar(T.cliente(estado.clientes.mariana), "/cliente/veiculos/novo", { tem: ["placa"] }, { set: { placa: "RKA4B21", marca: "Fiat", modelo: "Strada", ano: 2024, km: 100, porte: "picape" } });
  T.check("placa repetida: o app recusa ou aceita? (registrado)", true, "");
  T.info("placa repetida => " + (rv.ok ? "ACEITA (duplicou o veiculo)" : "recusada: " + rv.erro));
  const dupl = T.q("SELECT id FROM veiculos WHERE placa = 'RKA4B21'").length;
  T.check("placa duplicada não deveria gerar dois veículos", dupl === 1, `${dupl} veiculos com a mesma placa RKA4B21`);

  // ===================== PRESTADORES =====================
  T.secao("1.5 Cadastro de prestadores (16 categorias variadas)");
  let np = 300;
  for (const [chave, nome, categoria, cidade, tel, vh, desc, esp] of D.PRESTADORES) {
    np++;
    const doc = D.cnpj(np);
    const ja = T.q1("SELECT id FROM prestadores WHERE nome = ?", nome);
    if (ja) { estado.prestadores[chave] = ja.id; T.info(`${nome} ja existe (id ${ja.id})`); continue; }
    const res = await T.enviar(null, "/cadastro/prestador", { tem: ["cnpj", "admin_nome"] }, { set: { nome, cnpj: doc, categoria, cidade, telefone: tel, admin_nome: "Admin " + nome.split(" ")[0], senha: D.SENHA, confirma: D.SENHA } });
    const row = T.q1("SELECT id, categoria, documento FROM prestadores WHERE nome = ?", nome);
    T.check(`cadastrar ${nome} (${categoria})`, res.ok && row && res.location === "/prestador", res.erro || res.location);
    if (row) estado.prestadores[chave] = row.id;
  }
  salvar();

  T.secao("1.6 Cadastro de prestador: casos de erro e login");
  const p0 = T.q1("SELECT documento, admin_nome FROM prestadores WHERE id = ?", estado.prestadores.garcia);
  r = await T.enviar(null, "/cadastro/prestador", { tem: ["cnpj", "admin_nome"] }, { set: { nome: "CNPJ Repetido", cnpj: p0.documento, categoria: "oficina", cidade: "Blumenau", telefone: "(47) 0", admin_nome: "X", senha: D.SENHA, confirma: D.SENHA } });
  T.check("CNPJ repetido é recusado", !r.ok && /já está cadastrado|ja esta cadastrado/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/cadastro/prestador", { tem: ["cnpj", "admin_nome"] }, { set: { nome: "CNPJ Curto", cnpj: "123", categoria: "oficina", cidade: "Blumenau", telefone: "(47) 0", admin_nome: "X", senha: D.SENHA, confirma: D.SENHA } });
  T.check("CNPJ incompleto é recusado", !r.ok && /CNPJ/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(null, "/", { btn: "Entrar como prestador" }, { set: { cnpj: p0.documento, papel: "admin", nome: p0.admin_nome, senha: D.SENHA } });
  T.check("login do prestador (admin) com CNPJ e senha", r.ok && r.location === "/prestador", r.erro || r.location);
  r = await T.enviar(null, "/", { btn: "Entrar como prestador" }, { set: { cnpj: p0.documento, papel: "admin", nome: p0.admin_nome, senha: "errada123" } });
  T.check("login do prestador com senha errada é recusado", !r.ok, r.erro || r.location);
  r = await T.enviar(null, "/", { btn: "Entrar como prestador" }, { set: { cnpj: p0.documento, papel: "funcionario", nome: p0.admin_nome, senha: D.SENHA } });
  T.check("admin não entra como funcionário", !r.ok, r.erro || r.location);

  // ===================== DADOS DO PRESTADOR (sem tela) =====================
  T.secao("1.7 Perfil do prestador: valor da hora, descrição e especialidades");
  const tela = await T.get(T.prestador(estado.prestadores.garcia), "/prestador");
  const temCampoValorHora = /valor.?hora|Valor da hora/i.test(tela.html) || (await T.get(T.prestador(estado.prestadores.garcia), "/prestador/funcionarios")).html.includes("valor_hora");
  T.check("existe tela para o prestador definir valor da hora, descrição e especialidades", temCampoValorHora, "NAO EXISTE: o cadastro grava valor/hora = 0 e nao ha tela para editar. Configurado direto no banco para o teste.");
  const d = T.db();
  for (const [chave, nome, categoria, cidade, tel, vh, desc, esp] of D.PRESTADORES) {
    d.prepare("UPDATE prestadores SET valor_hora = ?, descricao = ?, especialidades = ?, telefone = ?, novo = 1 WHERE id = ?").run(vh, desc, JSON.stringify(esp), tel, estado.prestadores[chave]);
  }
  d.close();
  const zero = T.q("SELECT nome FROM prestadores WHERE id IN (" + Object.values(estado.prestadores).join(",") + ") AND valor_hora = 0 AND categoria IN ('oficina','eletrica','lavacao','pneus','lataria','som_insulfilm','ar_condicionado')");
  T.check("prestadores de serviço com valor/hora configurado", zero.length === 0, zero.map((x) => x.nome).join(", "));

  // ===================== FUNCIONÁRIOS =====================
  T.secao("1.8 Funcionários dos prestadores");
  const plano = { garcia: [["Valdir Garcia", "Mecânico-chefe", true, true, true], ["Kauê Santos", "Mecânico", false, true, false], ["Bianca Reis", "Atendente", false, false, true]], rotasul: [["Edson Marques", "Mecânico", true, true, false]], volt: [["Leandro Pires", "Eletricista", false, true, false]], cores: [["Cléber Mendes", "Funileiro", true, true, false]] };
  for (const [chave, lista] of Object.entries(plano)) {
    for (const [nome, funcao, retif, vist, fin] of lista) {
      const ja = T.q1("SELECT id FROM funcionarios WHERE prestador_id = ? AND nome = ?", estado.prestadores[chave], nome);
      if (ja) { estado.funcionarios[nome] = ja.id; continue; }
      const res = await T.enviar(T.prestador(estado.prestadores[chave]), "/prestador/funcionarios", { tem: ["nome", "senha"] }, { set: { nome, cpf: D.cpf(700 + Object.keys(estado.funcionarios).length), celular: "(47) 99999-0000", funcao, senha: D.SENHA }, marcar: [retif ? "pode_aprovar_retificacao" : null, vist ? "pode_vistoriar" : null, fin ? "pode_financeiro" : null].filter(Boolean), desmarcar: [vist ? null : "pode_vistoriar"].filter(Boolean) });
      const row = T.q1("SELECT id, pode_aprovar_retificacao a, pode_vistoriar v, pode_financeiro f FROM funcionarios WHERE nome = ? AND prestador_id = ?", nome, estado.prestadores[chave]);
      T.check(`funcionário ${nome} (${funcao})`, res.ok && row && !!row.a === retif && !!row.v === vist && !!row.f === fin, res.erro || JSON.stringify(row));
      if (row) estado.funcionarios[nome] = row.id;
    }
  }
  salvar();
  const pg = T.q1("SELECT documento FROM prestadores WHERE id = ?", estado.prestadores.garcia);
  r = await T.enviar(null, "/", { btn: "Entrar como prestador" }, { set: { cnpj: pg.documento, papel: "funcionario", nome: "Kauê Santos", senha: D.SENHA } });
  T.check("funcionário entra pelo CNPJ da empresa (nome com acento e senha)", r.ok && r.location === "/prestador", r.erro || r.location);
  const tf = await T.get(T.prestador(estado.prestadores.garcia, estado.funcionarios["Kauê Santos"]), "/prestador");
  T.check("funcionário vê menu reduzido (sem Funcionários e Financeiro)", tf.status === 200 && !/>Funcionários</.test(tf.html) && !/>Financeiro</.test(tf.html), "menu do funcionario mostra abas de administrador");

  // ===================== CATÁLOGO DA AUTOPEÇA =====================
  T.secao("1.9 Catálogo da autopeça parceira");
  const temTelaCatalogo = (await T.get(T.prestador(estado.prestadores.autopecas), "/prestador/estoque")).html.includes("Linha");
  T.info("a autopeça usa a mesma tela de estoque; o catálogo para as oficinas (tabela de peças) vem só dos dados iniciais");
  const dbw = T.db();
  const apId = estado.prestadores.autopecas;
  if (dbw.prepare("SELECT COUNT(*) n FROM pecas WHERE autopeca_id = ?").get(apId).n === 0) {
    const ins = dbw.prepare("INSERT INTO pecas (autopeca_id, familia, linha, marca, codigo, preco, garantia_meses, estoque, seguranca, prazo_dias) VALUES (?,?,?,?,?,?,?,?,?,?)");
    for (const p of D.CATALOGO_AUTOPECA) ins.run(apId, p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]);
  }
  dbw.close();
  const nCat = T.q1("SELECT COUNT(*) n FROM pecas WHERE autopeca_id = ?", apId).n;
  T.check("catálogo da autopeça carregado (" + D.CATALOGO_AUTOPECA.length + " peças)", nCat === D.CATALOGO_AUTOPECA.length, "gravadas: " + nCat);
  T.check("autopeça pode cadastrar o próprio catálogo pela tela", false, "NAO EXISTE tela para a autopeça cadastrar/editar o catalogo de pecas (so o seed). Carregado direto no banco para o teste.");

  // ===================== ESTOQUE =====================
  T.secao("1.10 Estoque dos prestadores (marcas e preços reais de mercado)");
  const ref = (fam, linha) => { const x = T.q1("SELECT MIN(preco) p FROM pecas WHERE familia = ? AND linha = ?", fam, linha); return x && x.p; };
  let totalItens = 0;
  for (const [chave, itens] of Object.entries(D.ESTOQUE)) {
    for (const [nome, codigo, marca, linha, qtd, un, custo, fam, minimo] of itens) {
      const ja = T.q1("SELECT id FROM estoque WHERE prestador_id = ? AND nome = ?", estado.prestadores[chave], nome);
      if (ja) continue;
      let venda = Math.round(custo * 1.35 * 100) / 100;
      const teto = fam && linha ? ref(fam, linha) : null;
      if (teto !== null && teto !== undefined) venda = Math.min(venda, Math.round(teto * 0.97 * 100) / 100);
      const res = await T.enviar(T.prestador(estado.prestadores[chave]), "/prestador/estoque", { tem: ["codigo", "custo"], btn: "Adicionar", indice: 0 }, { set: { nome, codigo, marca, linha, quantidade: qtd, unidade: un, custo, preco_venda: venda, minimo, familia: fam } });
      const row = T.q1("SELECT id, quantidade, preco_venda FROM estoque WHERE prestador_id = ? AND nome = ?", estado.prestadores[chave], nome);
      if (!T.check(`${chave}: ${nome} (${qtd} ${un})`, res.ok && row && row.quantidade === qtd, res.erro || JSON.stringify(row))) continue;
      totalItens++;
    }
  }
  T.info(`${totalItens} itens de estoque cadastrados nesta rodada`);
  // regra: peça do estoque próprio não pode custar mais que na autopeça parceira
  const rfo = ref("Filtro de óleo", "primeira");
  r = await T.enviar(T.prestador(estado.prestadores.rotasul), "/prestador/estoque", { tem: ["codigo", "custo"], btn: "Adicionar" }, { set: { nome: "Filtro de óleo caro demais", codigo: "TESTE", marca: "Mann-Filter", linha: "primeira", quantidade: 1, unidade: "un", custo: 20, preco_venda: rfo + 30, minimo: 1, familia: "Filtro de óleo" } });
  T.check("preço de venda acima do da autopeça parceira é recusado", !r.ok && /acima do da autope/i.test(r.erro), r.erro || r.location);
  r = await T.enviar(T.prestador(estado.prestadores.rotasul), "/prestador/estoque", { tem: ["codigo", "custo"], btn: "Adicionar" }, { set: { nome: "", codigo: "X", marca: "", linha: "", quantidade: 1, unidade: "un", custo: 1, preco_venda: 1, minimo: 1, familia: "" } });
  T.check("item de estoque sem nome é recusado", !r.ok, r.erro || r.location);

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 1: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase1");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
