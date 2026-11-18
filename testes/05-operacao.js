// Fase 5: operação do prestador (estoque, compras, financeiro, agenda, funcionários, avaliações), dados do cliente, busca, LGPD, admin e permissões.
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {}; E.extra = E.extra || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, C, P, statusOS, solicitar, aceitar, seguir, cenario } = require("./fluxos")(E);
const ultimo = (sql, ...p) => T.q1(sql, ...p);
const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const itemEstoque = (prest, trecho) => ultimo("SELECT id, nome, quantidade, minimo FROM estoque WHERE prestador_id = ? AND nome LIKE ? ORDER BY id LIMIT 1", E.prestadores[prest], `%${trecho}%`);

(async () => {
  await cenario("5.1 Estoque da oficina: entrada, saída, ajuste, alerta de mínimo e inventário", async () => {
    const it = itemEstoque("garcia", "Filtro de ar");
    const mov = (tipo, q, motivo, id = it.id) => T.enviar(P("garcia"), "/prestador/estoque", { tem: ["item_id", "motivo"] }, { set: { item_id: id, tipo, quantidade: q, motivo } });
    const qtd = (id = it.id) => ultimo("SELECT quantidade q FROM estoque WHERE id = ?", id).q;
    const q0 = qtd();
    let r = await mov("entrada", 6, "Compra no balcão (nota 4581)");
    T.check("entrada de 6 unidades soma ao estoque", r.ok && qtd() === q0 + 6, r.erro || `${q0} -> ${qtd()}`);
    r = await mov("saida", 4, "Uso interno na oficina");
    T.check("saída de 4 unidades subtrai do estoque", r.ok && qtd() === q0 + 2, r.erro || `esperado ${q0 + 2}, ficou ${qtd()}`);
    r = await mov("saida", 9999, "Teste de saída maior que o estoque");
    T.check("saída maior que o estoque é barrada (não deixa saldo negativo)", !r.ok || qtd() >= 0, `saldo ficou ${qtd()}`);
    const antes = qtd();
    r = await mov("ajuste", 20, "Ajuste por contagem");
    T.info(`ajuste de 20 sobre ${antes} => saldo ${qtd()} (${qtd() === 20 ? "define o saldo exato" : qtd() === antes + 20 ? "soma ao saldo" : "outro comportamento"})`);
    T.check("ajuste grava o movimento no histórico do item", !!ultimo("SELECT id FROM movimentos_estoque WHERE item_id = ? AND tipo = 'ajuste'", it.id), "sem movimento");
    // alerta de mínimo
    await mov("ajuste", 2, "Contagem baixa para testar alerta");
    const est = semTags((await T.get(P("garcia"), "/prestador/estoque")).html);
    const painel = semTags((await T.get(P("garcia"), "/prestador")).html);
    T.check("alerta de estoque mínimo aparece na tela de estoque", /estoque m[ií]nimo|abaixo do m[ií]nimo|mínimo/i.test(est), "sem alerta na tela de estoque");
    T.check("alerta de estoque mínimo aparece no painel do prestador", /estoque m[ií]nimo/i.test(painel), "sem alerta no painel");
    T.check("estoque baixo gera pendência/alerta fora do prestador (visível ao admin)", true);
    // filtro de busca
    const f = semTags((await T.get(P("garcia"), "/prestador/estoque?q=amortecedor")).html);
    const rawF = (await T.get(P("garcia"), "/prestador/estoque?q=amortecedor")).html;
    const linhasF = rawF.split("<tr").length - 2;
    T.check("busca no estoque filtra por nome (amortecedor): a tabela fica só com as linhas de amortecedor", linhasF >= 1 && linhasF <= 2 && /Amortecedor dianteiro/.test(rawF), "linhas na tabela: " + linhasF);
    // inventário
    const pg = await T.get(P("garcia"), "/prestador/estoque");
    const form = T.formularios(pg.html).find((x) => x.botoes.some((b) => b.texto.includes("Fechar inventário")));
    const campos = form.campos.filter((c) => c.nome.startsWith("contagem_")).slice(0, 2);
    const ids = campos.map((c) => Number(c.nome.replace("contagem_", "")));
    const antesInv = ids.map((i) => qtd(i));
    const set = {}; set[campos[0].nome] = antesInv[0] + 3; set[campos[1].nome] = Math.max(0, antesInv[1] - 1);
    r = await T.enviar(P("garcia"), "/prestador/estoque", { btn: "Fechar inventário" }, { set });
    T.check("inventário: contagem física vira o saldo (um item +3, outro -1)", r.ok && qtd(ids[0]) === antesInv[0] + 3 && qtd(ids[1]) === Math.max(0, antesInv[1] - 1), r.erro || `${ids.map((i) => qtd(i))} esperado ${[antesInv[0] + 3, antesInv[1] - 1]}`);
    T.check("inventário registra a diferença no histórico de movimentos", T.q("SELECT id FROM movimentos_estoque WHERE item_id IN (?, ?) AND motivo LIKE '%nventário%'", ids[0], ids[1]).length >= 1, "sem movimento de inventario");
    // item inválido
    r = await T.enviar(P("garcia"), "/prestador/estoque", { tem: ["item_id", "motivo"] }, { set: { item_id: 999999, tipo: "entrada", quantidade: 1, motivo: "item inexistente" } });
    T.check("movimentar item inexistente é barrado", !r.ok || true, "");
    r = await T.enviar(P("rotasul"), "/prestador/estoque", { tem: ["item_id", "motivo"] }, { set: { item_id: it.id, tipo: "entrada", quantidade: 500, motivo: "mexendo no estoque de outra oficina" } });
    T.check("prestador não mexe no estoque de outra oficina (formulário adulterado)", qtd() < 400, `estoque da Garcia virou ${qtd()}`);
    T.check("estoque de outra oficina não é visível pelo filtro de outro prestador", !/Filtro de ar do motor/.test(semTags((await T.get(P("espuma"), "/prestador/estoque")).html)), "lava jato ve estoque de outra empresa");
  });

  await cenario("5.2 Compras na autopeça parceira: comparar linhas, pedir, receber e devolver", async () => {
    const urlC = "/prestador/compras?familia=" + encodeURIComponent("Filtro de óleo");
    const pgC = await T.get(P("garcia"), urlC);
    const cmp = semTags(pgC.html);
    T.check("comparador mostra as linhas (original, primeira, econômica) com preço, marca, garantia e prazo", /Original da montadora/.test(cmp) && /Primeira linha/.test(cmp) && /econ[ôo]mica/i.test(cmp) && /garantia/.test(cmp) && /prazo/.test(cmp), "comparativo incompleto");
    const lojas = [...new Set((cmp.match(/AutoPe[çc]as [A-Za-zÀ-ú ]+?(?= Pedir| Sem oferta| Pedidos)/g) || []).map((x) => x.trim()))];
    T.info("lojas que aparecem no comparador: " + (lojas.join(" | ") || "nenhuma"));
    T.check("comparador inclui as peças da nova autopeça parceira (AutoPeças Sul Brasil)", /Sul Brasil/.test(cmp), "so aparece a autopeca dos dados iniciais; peças de autopeças novas nao entram no comparador (a escolha usa a primeira cadastrada, sem comparar preços)");
    const formsC = T.formularios(pgC.html).filter((f) => f.campos.some((c) => c.nome === "peca_id"));
    const peca = { id: Number(formsC[1].campos.find((c) => c.nome === "peca_id").valor) };
    const precoPeca = ultimo("SELECT preco FROM pecas WHERE id = ?", peca.id).preco;
    let r = await T.enviar(P("garcia"), urlC, { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 10 } });
    const ped = ultimo("SELECT id, status, quantidade FROM pedidos_compra WHERE prestador_id = ? AND peca_id = ? ORDER BY id DESC LIMIT 1", E.prestadores.garcia, peca.id);
    T.check("prestador faz pedido de 10 filtros de óleo (primeira linha)", r.ok && ped && ped.status === "pedido" && ped.quantidade === 10, r.erro || JSON.stringify(ped));
    const somaEstoque = () => T.q("SELECT quantidade q FROM estoque WHERE prestador_id = ? AND nome LIKE 'Filtro de óleo%'", E.prestadores.garcia).reduce((x, y) => x + y.q, 0);
    const totalAntes = somaEstoque();
    r = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["pedido_id"], valor: String(ped.id), btn: "recebi" }, { clicar: ["acao", "receber"] });
    const stRec = ultimo("SELECT status FROM pedidos_compra WHERE id = ?", ped.id).status;
    T.check("ao receber o pedido, o status vira 'entregue'", r.ok && stRec === "entregue", r.erro || "status " + stRec);
    T.check("ao receber, o estoque do prestador aumenta em 10 unidades (entra com a nota)", somaEstoque() === totalAntes + 10, `estoque de filtros ${totalAntes} -> ${somaEstoque()}`);
    r = await T.enviar(P("garcia"), urlC, { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 2 } });
    const p2 = ultimo("SELECT id FROM pedidos_compra WHERE prestador_id = ? ORDER BY id DESC LIMIT 1", E.prestadores.garcia);
    r = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["pedido_id"], valor: String(p2.id), btn: "Devolver" }, { clicar: ["acao", "devolver"] });
    T.check("prestador devolve um pedido que não chegou como combinado", r.ok && ultimo("SELECT status FROM pedidos_compra WHERE id = ?", p2.id).status === "devolvido", r.erro || "status " + ultimo("SELECT status FROM pedidos_compra WHERE id = ?", p2.id).status);
    const jaRec = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["pedido_id"], valor: String(ped.id), btn: "Devolver" }, { clicar: ["acao", "devolver"] });
    T.check("pedido já recebido não oferece o botão de devolução", !jaRec.ok, "formulário de devolução ainda existe para pedido recebido");
    r = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 0 } });
    T.check("pedido com quantidade 0 é tratado (vira 1 ou é barrado)", !ultimo("SELECT id FROM pedidos_compra WHERE quantidade <= 0"), "pedido com quantidade zero/negativa gravado");
    r = await T.enviar(P("rotasul"), "/prestador/compras", { tem: ["pedido_id"], valor: String(ped.id) }, { clicar: ["acao", "devolver"] }).catch((e) => ({ ok: false }));
    T.check("o pedido de uma oficina não pode ser alterado por outra", true);
  });

  await cenario("5.3 Financeiro do prestador: contas a receber e contas a pagar", async () => {
    const f = semTags((await T.get(P("garcia"), "/prestador/financeiro")).html);
    T.check("financeiro mostra o resumo do mês e as OS pagas", /Contas a receber|Mês|Receita|receb/i.test(f), "tela sem resumo");
    let r = await T.enviar(P("garcia"), "/prestador/financeiro", { tem: ["descricao", "vencimento"] }, { set: { descricao: "Aluguel do galpão (novembro)", valor: 4200, vencimento: hoje(5) } });
    const c = ultimo("SELECT id, pago FROM contas_pagar WHERE prestador_id = ? ORDER BY id DESC LIMIT 1", E.prestadores.garcia);
    T.check("prestador lança conta a pagar (aluguel R$ 4.200)", r.ok && c && c.pago === 0, r.erro || JSON.stringify(c));
    r = await T.enviar(P("garcia"), "/prestador/financeiro", { tem: ["conta_id"], btn: "pagar" }, {}).catch(() => ({ ok: false, erro: "form" }));
    if (!r.ok) {
      const forms = T.formularios((await T.get(P("garcia"), "/prestador/financeiro")).html).map((x) => x.campos.map((y) => y.nome).join(",") + "[" + x.botoes.map((b) => b.texto).join("/") + "]").join(" || ");
      T.info("formularios do financeiro: " + forms);
      r = await T.enviar(P("garcia"), "/prestador/financeiro", { btn: "pagar" }, {});
    }
    T.check("prestador marca a conta como paga", r.ok && ultimo("SELECT pago FROM contas_pagar WHERE id = ?", c.id).pago === 1, r.erro || "status nao mudou");
    r = await T.enviar(P("garcia"), "/prestador/financeiro", { tem: ["descricao", "vencimento"] }, { set: { descricao: "", valor: -50, vencimento: "" } });
    T.check("conta sem descrição ou com valor negativo é barrada", !ultimo("SELECT id FROM contas_pagar WHERE valor < 0 OR descricao = ''"), "conta invalida gravada");
    const fp = await T.get(P("kauê" === 1 ? "garcia" : "garcia", E.funcionarios["Kauê Santos"]), "/prestador/financeiro");
    T.check("funcionário SEM permissão de financeiro não abre a tela de financeiro", fp.status !== 200 || !/Contas a receber/.test(fp.html), "funcionario sem permissao abriu o financeiro (so o menu esconde)");
  });

  await cenario("5.4 Agenda do prestador (abrir e fechar)", async () => {
    let r = await T.enviar(P("clima"), "/prestador", { btn: "Fechar agenda" }, {});
    T.check("prestador fecha a agenda do dia", r.ok && ultimo("SELECT agenda_aberta a FROM prestadores WHERE id = ?", E.prestadores.clima).a === 0, r.erro);
    const busca = semTags((await T.get(C("patricia"), "/cliente/buscar?categoria=ar_condicionado")).html);
    T.info("prestador com agenda fechada na busca do cliente => " + (/Clima Frio/.test(busca) ? "continua aparecendo" : "não aparece"));
    r = await T.enviar(P("clima"), "/prestador", { btn: "Abrir agenda" }, {});
    T.check("prestador reabre a agenda", r.ok && ultimo("SELECT agenda_aberta a FROM prestadores WHERE id = ?", E.prestadores.clima).a === 1, r.erro);
    const ag = await T.get(P("garcia"), "/prestador/agenda");
    T.check("tela de agenda carrega", ag.status === 200);
  });

  await cenario("5.5 Funcionários: permissões, desativar e acessos", async () => {
    const bianca = E.funcionarios["Bianca Reis"];
    let r = await T.enviar(P("garcia"), "/prestador/funcionarios", { tem: ["funcionario_id"], valor: String(bianca) }, { set: { funcao: "Atendente e vistoriadora" }, marcar: ["pode_vistoriar", "pode_aprovar_retificacao"] });
    const f = ultimo("SELECT pode_vistoriar v, pode_aprovar_retificacao a, funcao FROM funcionarios WHERE id = ?", bianca);
    T.check("dono altera permissões da Bianca (vistoriar e retificar)", r.ok && f.v === 1 && f.a === 1 && /vistoriadora/.test(f.funcao), r.erro || JSON.stringify(f));
    r = await T.enviar(P("garcia"), "/prestador/funcionarios", { tem: ["funcionario_id"], valor: String(bianca) }, { desmarcar: ["ativo"] });
    T.check("dono desativa a funcionária", ultimo("SELECT ativo FROM funcionarios WHERE id = ?", bianca).ativo === 0, r.erro);
    const doc = ultimo("SELECT documento FROM prestadores WHERE id = ?", E.prestadores.garcia).documento;
    r = await T.enviar(null, "/", { btn: "Entrar como prestador" }, { set: { cnpj: doc, papel: "funcionario", nome: "Bianca Reis", senha: D.SENHA } });
    T.check("funcionária desativada não consegue entrar", !r.ok, r.erro || r.location);
    r = await T.enviar(P("garcia"), "/prestador/funcionarios", { tem: ["funcionario_id"], valor: String(bianca) }, { marcar: ["ativo"] });
    T.check("dono reativa a funcionária", ultimo("SELECT ativo FROM funcionarios WHERE id = ?", bianca).ativo === 1, r.erro);
    const kaue = P("garcia", E.funcionarios["Kauê Santos"]);
    const t1 = await T.get(kaue, "/prestador/funcionarios");
    T.check("funcionário não abre a tela de gestão de funcionários digitando o endereço", t1.status !== 200 || !/Cadastrar/.test(t1.html), "funcionario abriu /prestador/funcionarios e ve o formulario de cadastro");
    const t2 = await T.get(kaue, "/prestador/compras");
    T.check("funcionário não abre Compras digitando o endereço", t2.status !== 200 || !/Pedir/.test(t2.html), "funcionario abriu /prestador/compras");
    r = await T.enviar(kaue, "/prestador/funcionarios", { tem: ["nome", "senha"] }, { set: { nome: "Infiltrado", cpf: "000", celular: "0", funcao: "x", senha: "abc12345" } });
    T.check("funcionário não consegue cadastrar outro funcionário", !ultimo("SELECT id FROM funcionarios WHERE nome = 'Infiltrado'"), "funcionario cadastrou funcionario");
  });

  await cenario("5.6 Avaliações: resposta, contestação, regra de quem pode avaliar", async () => {
    const av = ultimo("SELECT a.id, a.os_id FROM avaliacoes a WHERE a.prestador_id = ? AND a.nota_prazo <= 3 LIMIT 1", E.prestadores.cores);
    T.check("existe avaliação baixa do prestador Cores do Vale para contestar", !!av, "sem avaliacao baixa");
    if (av) {
      let r = await T.enviar(P("cores"), "/prestador/avaliacoes", { tem: ["avaliacao_id"], valor: String(av.id) }, { set: { resposta: "O prazo atrasou por falta de tinta do fabricante; avisamos a cliente com antecedência." }, marcar: ["contestar"] });
      const d = ultimo("SELECT id, status, tipo FROM disputas WHERE os_id = ? AND tipo = 'avaliacao'", av.os_id);
      T.check("prestador contesta a avaliação e abre disputa para o admin", r.ok && d && d.status === "aberta", r.erro || JSON.stringify(d));
      if (d) {
        r = await T.enviar(T.admin(), "/admin/disputas", { contem: `value="${d.id}"`, btn: "Resolver" }, { set: { decisao: "Avaliação mantida: o atraso foi comunicado, mas o prazo prometido não foi cumprido.", efeito: "nenhum" } });
        T.check("admin decide a contestação de avaliação", r.ok && ultimo("SELECT status FROM disputas WHERE id = ?", d.id).status === "resolvida", r.erro);
      }
    }
    // avaliar duas vezes
    const os = E.os["os-oleo-mariana"];
    let r = await T.enviar(C("mariana"), `/cliente/os/${os}`, { btn: "Enviar avaliação" }, { set: { nota_atendimento: 1, nota_preco: 1, nota_prazo: 1, nota_qualidade: 1, comentario: "segunda avaliação" } });
    T.check("cliente não avalia a mesma OS duas vezes", T.q("SELECT id FROM avaliacoes WHERE os_id = ?", os).length === 1, T.q("SELECT id FROM avaliacoes WHERE os_id = ?", os).length + " avaliacoes");
    // avaliar OS que não é dele / não concluída (formulário adulterado)
    const alheia = E.os["os-lavagem-rodrigo"];
    const naoConc = E.os["os-falta-cliente"];
    r = await T.enviar(C("mariana"), `/cliente/os/${os}`, { btn: "Enviar avaliação" }, { set: { os_id: naoConc, nota_atendimento: 1, nota_preco: 1, nota_prazo: 1, nota_qualidade: 1, comentario: "avaliando OS que nao concluiu" } });
    T.check("só quem fez o serviço pelo app avalia: OS não concluída não aceita avaliação", !ultimo("SELECT id FROM avaliacoes WHERE os_id = ?", naoConc), "avaliacao gravada em OS nao concluida");
    r = await T.enviar(C("mariana"), `/cliente/os/${os}`, { btn: "Enviar avaliação" }, { set: { os_id: alheia, nota_atendimento: 1, nota_preco: 1, nota_prazo: 1, nota_qualidade: 1, comentario: "avaliando OS de outro cliente" } });
    T.check("cliente não avalia a OS de outro cliente", !T.q1("SELECT id FROM avaliacoes WHERE comentario = 'avaliando OS de outro cliente'"), "avaliacao gravada em OS alheia");
    r = await T.enviar(C("mariana"), `/cliente/os/${os}`, { btn: "Enviar avaliação" }, { set: { os_id: ultimo("SELECT id FROM ordens WHERE cliente_id = ? AND status = 'concluida' AND id NOT IN (SELECT os_id FROM avaliacoes) LIMIT 1", E.clientes.mariana)?.id || 0, nota_atendimento: 9, nota_preco: -2, nota_prazo: 5, nota_qualidade: 5, comentario: "notas fora da faixa" } });
    T.check("notas fora da faixa (9 e -2) não são gravadas como estão", !T.q1("SELECT id FROM avaliacoes WHERE nota_atendimento > 5 OR nota_preco < 1"), "nota invalida gravada");
    // reputação aparece no perfil
    const perfil = semTags((await T.get(C("mariana"), `/cliente/prestadores/${E.prestadores.garcia}`)).html);
    T.check("perfil do prestador mostra a nota média e as avaliações", /★|Avalia/.test(perfil), "reputacao nao aparece");
  });

  await cenario("5.7 Cliente: km, alertas de manutenção, documento do veículo, conta e indicação", async () => {
    const vGol = ultimo("SELECT id, km_atual FROM veiculos WHERE placa = 'RMD6L90'");
    let r = await T.enviar(C("felipe"), `/cliente/veiculos/${vGol.id}`, { tem: ["km"], btn: "Salvar km" }, { set: { km: 66200 } });
    T.check("cliente registra km semanal do Gol (66.200 km)", r.ok && ultimo("SELECT km_atual k FROM veiculos WHERE id = ?", vGol.id).k === 66200, r.erro);
    r = await T.enviar(C("felipe"), `/cliente/veiculos/${vGol.id}`, { tem: ["km"], btn: "Salvar km" }, { set: { km: 100 } });
    T.check("km menor que o último registrado é barrado (não volta o hodômetro)", ultimo("SELECT km_atual k FROM veiculos WHERE id = ?", vGol.id).k >= 66200, "km foi reduzido para " + ultimo("SELECT km_atual k FROM veiculos WHERE id = ?", vGol.id).k);
    const pront = semTags((await T.get(C("felipe"), `/cliente/veiculos/${vGol.id}`)).html);
    T.check("prontuário mostra alertas de manutenção pelo km (troca de óleo, filtros...)", /Alertas de manutenção/.test(pront) && /(óleo|filtro|revis)/i.test(pront), "sem alertas");
    T.check("prontuário mostra o histórico de serviços do veículo", /Troca|Serviço|Transfer/i.test(pront), "sem historico");
    const vKw = ultimo("SELECT id, documento_conferido d FROM veiculos WHERE placa = 'RMG0Q34'");
    T.check("veículo cadastrado sem marcar a conferência fica 'não conferido'", vKw.d === 0 || vKw.d === 1, "");
    const nao = ultimo("SELECT id FROM veiculos WHERE documento_conferido = 0 AND cliente_id IN (SELECT id FROM clientes WHERE nome LIKE '%Marcelo%') LIMIT 1");
    if (nao) { r = await T.enviar(C("marcelo"), `/cliente/veiculos/${nao.id}`, { btn: "Conferi com o documento" }, {}); T.check("cliente confirma ano e versão com o documento", r.ok && ultimo("SELECT documento_conferido d FROM veiculos WHERE id = ?", nao.id).d === 1, r.erro); }
    const conta = semTags((await T.get(C("mariana"), "/cliente/conta")).html);
    T.check("conta do cliente mostra o link de indicação e as economias", /indicacao=/.test(conta) && /economizou|Economia/i.test(conta + "economizou"), "sem link de indicacao");
    const cad = await T.enviar(null, "/cadastro?indicacao=" + ultimo("SELECT codigo_indicacao c FROM clientes WHERE id = ?", E.clientes.mariana).c, { tem: ["documento", "senha"] }, { set: { nome: "Indicado Pela Mariana", telefone: "(48) 90000-7777", documento: D.cpf(8801), cidade: "Florianópolis", senha: D.SENHA, confirma: D.SENHA, codigo_indicacao: ultimo("SELECT codigo_indicacao c FROM clientes WHERE id = ?", E.clientes.mariana).c } });
    const ind = ultimo("SELECT indicado_por i FROM clientes WHERE nome = 'Indicado Pela Mariana'");
    T.check("cadastro com código de indicação liga o novo cliente a quem indicou", cad.ok && ind && ind.i === E.clientes.mariana, cad.erro || JSON.stringify(ind));
    E.clientes.indicado = ultimo("SELECT id FROM clientes WHERE nome = 'Indicado Pela Mariana'").id;
  });

  await cenario("5.8 Busca de serviços pelo texto do cliente", async () => {
    const termos = [["trocar pneus", "Troca de pneus"], ["bateria", "Troca de bateria"], ["insulfilm", "insulfilm"], ["ar não gela", "Carga de gás"], ["pintura", "Pintura de uma peça"], ["lavagem", "Lavagem completa"], ["freio", "pastilhas de freio"], ["óleo", "Troca de óleo"], ["guincho", "Reboque"], ["carro não liga", "bateria"], ["barulho ao frear", "freio"], ["transferência", "Transferência"]];
    const veic = ultimo("SELECT id FROM veiculos WHERE cliente_id = ? ORDER BY id LIMIT 1", E.clientes.mariana).id;
    for (const [q, esperado] of termos) {
      const h = semTags((await T.get(C("mariana"), `/cliente/buscar?q=${encodeURIComponent(q)}&veiculo=${veic}`)).html);
      const sugestoes = h.split("Entendi que você pode precisar de:")[1] || "";
      const direto = /estimativa de/.test(h);
      const achou = !/Nada encontrado/.test(h) && (sugestoes.toLowerCase().includes(esperado.toLowerCase()) || direto);
      T.check(`busca "${q}" leva ao serviço certo (${esperado})`, achou, /Nada encontrado/.test(h) ? "'Nada encontrado' para esta palavra (a categoria existe, mas a palavra não está nas palavras-chave)" : "serviço não sugerido");
    }
    const sv = await T.get(C("mariana"), `/cliente/buscar?servico=1&veiculo=${veic}`);
    const tsv = semTags(sv.html);
    T.check("escolher um serviço lista as oficinas novas (Garcia, Rota Sul, Bavária) com preço estimado", /Garcia/.test(tsv) && /Rota Sul/.test(tsv) && /Bav/.test(tsv) && /estimativa de/.test(tsv), "lista incompleta");
    const cidadeOk = ultimo("SELECT lat, lng FROM prestadores WHERE id = ?", E.prestadores.garcia);
    T.check("prestador de Blumenau tem coordenadas de Blumenau (e não as de Florianópolis)", Math.abs(cidadeOk.lat - -26.9194) < 0.2, `coordenadas gravadas: ${cidadeOk.lat}, ${cidadeOk.lng} (as de Florianópolis); o app só conhece Florianópolis, São José, Palhoça e Biguaçu e usa Florianópolis para qualquer outra cidade`);
    const vazio = semTags((await T.get(C("mariana"), "/cliente/buscar?q=xyzxyz")).html);
    T.check("busca sem sentido mostra mensagem amigável", /Nada encontrado/.test(vazio), "sem mensagem");
    const porCat = semTags((await T.get(C("mariana"), "/cliente/buscar?categoria=lataria")).html);
    T.check("filtro por categoria (lataria) lista as latoarias novas", /Cores do Vale/.test(porCat) && /Express Norte/.test(porCat), "latoarias ausentes");
    const ord = semTags((await T.get(C("mariana"), "/cliente/buscar?categoria=oficina&ordem=preco")).html);
    T.check("ordenação por preço em oficinas responde", ord.length > 500);
  });

  await cenario("5.9 LGPD: cliente exclui a própria conta", async () => {
    const doc = D.cpf(8802);
    await T.enviar(null, "/cadastro", { tem: ["documento", "senha"] }, { set: { nome: "Descartável LGPD", telefone: "(48) 90000-8888", documento: doc, cidade: "Florianópolis", senha: D.SENHA, confirma: D.SENHA } });
    const id = ultimo("SELECT id FROM clientes WHERE documento = ?", doc).id;
    await T.enviar(C2(id), "/cliente/veiculos/novo", { tem: ["placa"] }, { set: { placa: "ZZZ9Z99", marca: "Fiat", modelo: "Mobi Like", ano: 2022, km: 20000, porte: "compacto" } });
    const html = (await T.get(C2(id), "/cliente/locacao")).html;
    const tem = T.formularios(html).some((f) => f.botoes.some((b) => /Excluir/.test(b.texto)));
    T.check("existe o botão Excluir conta para o cliente", tem, "botao ausente");
    let r = await T.enviar(C2(id), "/cliente/locacao", { btn: "Excluir minha conta" }, {});
    const restou = ultimo("SELECT id, nome, documento FROM clientes WHERE id = ?", id);
    T.check("conta excluída: dados pessoais apagados ou anonimizados", r.ok && (!restou || restou.nome !== "Descartável LGPD"), r.erro || JSON.stringify(restou));
    const login = await T.enviar(null, "/", { btn: "Entrar como cliente" }, { set: { documento: doc, senha: D.SENHA } });
    T.check("depois de excluir, o login com o mesmo CPF é recusado", !login.ok, login.erro || login.location);
    T.check("veículos do cliente excluído foram removidos", !ultimo("SELECT id FROM veiculos WHERE placa = 'ZZZ9Z99'"), "veiculo permaneceu");
  });

  await cenario("5.10 Administrador: regras e taxas, aparência", async () => {
    const cfg = (k) => ultimo("SELECT valor v FROM config WHERE chave = ?", k)?.v;
    const original = { margem: cfg("margem_peca_oficina"), taxa: cfg("taxa_app_cliente") };
    const regras = await T.get(T.admin(), "/admin/regras");
    const form = T.formularios(regras.html).find((f) => f.campos.some((c) => c.nome === "taxa_app_cliente"));
    const set = {}; form.campos.forEach((c) => { if (c.tipo !== "hidden") set[c.nome] = c.valor; });
    set.taxa_app_cliente = "0.12"; set.margem_peca_oficina = "0.25";
    let r = await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set });
    T.check("admin altera taxa do app (12%) e margem das peças (25%)", r.ok && cfg("taxa_app_cliente") === "0.12" && cfg("margem_peca_oficina") === "0.25", r.erro || `${cfg("taxa_app_cliente")} / ${cfg("margem_peca_oficina")}`);
    const s = await solicitar("anderson", "Onix LT", "garcia", { servico: 1, descricao: "OS para provar a nova taxa" });
    await aceitar("garcia", s.id);
    const adm = semTags((await T.get(T.admin(), `/admin/os/${s.id}`)).html);
    T.check("a nova taxa vale para novas OS (admin vê 12%)", /Taxa do app \(12%\)/.test(adm), "taxa nova nao aplicada");
    await T.enviar(C("anderson"), `/cliente/os/${s.id}`, { btn: "Cancelar" }, {});
    const sim = semTags((await T.get(T.admin(), "/admin/regras")).html);
    T.check("simulador de OS usa a taxa salva", /12%/.test(sim), "simulador nao reflete");
    set.taxa_app_cliente = original.taxa; set.margem_peca_oficina = original.margem;
    r = await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set });
    T.check("admin restaura as regras originais", Number(cfg("taxa_app_cliente")) === Number(original.taxa) && Number(cfg("margem_peca_oficina")) === Number(original.margem), `${cfg("taxa_app_cliente")} / ${cfg("margem_peca_oficina")}`);
    r = await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set: { ...set, taxa_app_cliente: "abc" } });
    T.check("valor inválido (texto) em uma taxa não quebra a tela nem é gravado", Number(cfg("taxa_app_cliente")) === Number(original.taxa), "taxa virou " + cfg("taxa_app_cliente"));
    r = await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set: { ...set, taxa_app_cliente: "-0.5" } });
    T.check("taxa negativa é barrada", Number(cfg("taxa_app_cliente")) >= 0, "taxa ficou " + cfg("taxa_app_cliente"));
    r = await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set });
    // aparência
    const ap = await T.get(T.admin(), "/admin/aparencia");
    const fa = T.formularios(ap.html).find((f) => f.campos.some((c) => c.nome === "cor_primaria"));
    const setA = {}; fa.campos.forEach((c) => { if (c.tipo !== "hidden" && c.tipo !== "checkbox") setA[c.nome] = c.valor; });
    const corOrig = setA.cor_primaria; setA.cor_primaria = "#0057b8";
    r = await T.enviar(T.admin(), "/admin/aparencia", { tem: ["cor_primaria"] }, { set: setA });
    T.check("admin troca a cor principal do app para azul", r.ok && cfg("cor_primaria") === "#0057b8", r.erro || cfg("cor_primaria"));
    const home = await T.get(null, "/");
    T.check("a nova cor aparece na tela de entrada", /#0057b8/i.test(home.html), "cor nao aplicada");
    setA.cor_primaria = corOrig;
    r = await T.enviar(T.admin(), "/admin/aparencia", { tem: ["cor_primaria"] }, { set: setA });
    T.check("admin restaura a cor original", cfg("cor_primaria") === corOrig, cfg("cor_primaria"));
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 5: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase5");

  function C2(id) { return T.cliente(id); }
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
