// Fase 8: confere uma a uma as correções feitas depois do relatório do teste completo.
const fs = require("fs"); const path = require("path"); const { DatabaseSync } = require("node:sqlite");
const T = require("./lib"); const D = require("./dados");
const E = JSON.parse(fs.readFileSync(path.join(__dirname, "estado.json"), "utf8"));
const { C, P, cenario } = require("./fluxos")(E);
const q1 = T.q1; const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const abrir = () => new DatabaseSync(path.join(__dirname, "..", "app", "data", "app.db"), { timeout: 10000 });
const cfg = (k) => { const r = q1("SELECT valor FROM config WHERE chave = ?", k); return r ? Number(r.valor) : null; };

(async () => {
  // ajuste único dos dados antigos: mensagens passam a ter destinatário (coluna nova)
  const w = abrir();
  try {
    w.exec("UPDATE mensagens SET para_cliente_id = COALESCE((SELECT m2.de_cliente_id FROM mensagens m2 WHERE m2.anuncio_id = mensagens.anuncio_id AND m2.de_cliente_id <> mensagens.de_cliente_id AND m2.id < mensagens.id ORDER BY m2.id DESC LIMIT 1), 0) WHERE para_cliente_id = 0 AND de_cliente_id = (SELECT vendedor_id FROM anuncios WHERE id = mensagens.anuncio_id)");
    w.exec("UPDATE mensagens SET para_cliente_id = (SELECT vendedor_id FROM anuncios WHERE id = mensagens.anuncio_id) WHERE para_cliente_id = 0 AND de_cliente_id <> (SELECT vendedor_id FROM anuncios WHERE id = mensagens.anuncio_id)");
  } catch (e) { console.log("ajuste das mensagens:", e.message); }
  w.close();

  await cenario("8.1 Permissões do funcionário no servidor", async () => {
    const kaue = P("garcia", E.funcionarios["Kauê Santos"]);
    const fin = q1("SELECT pode_financeiro p FROM funcionarios WHERE id = ?", E.funcionarios["Kauê Santos"]).p;
    for (const rota of ["/prestador/funcionarios", "/prestador/compras", "/prestador/estoque", "/prestador/historico", "/prestador/promocoes", "/prestador/perfil"]) {
      const r = await T.get(kaue, rota);
      T.check(`funcionário digitando ${rota} é mandado de volta ao painel`, r.status !== 200, "status " + r.status);
    }
    const f = await T.get(kaue, "/prestador/financeiro");
    T.check("financeiro: abre só se o funcionário tiver a permissão (permissão=" + fin + ")", fin ? f.status === 200 : f.status !== 200, "status " + f.status);
    await T.enviar(kaue, "/prestador/funcionarios", { tem: ["nome", "senha"] }, { set: { nome: "Infiltrado2", cpf: "000", celular: "0", funcao: "x", senha: "abc12345" } }).catch(() => ({}));
    T.check("funcionário não cadastra outro funcionário", !q1("SELECT id FROM funcionarios WHERE nome = 'Infiltrado2'"), "cadastrou");
    T.check("dono continua abrindo todas as telas", (await T.get(P("garcia"), "/prestador/funcionarios")).status === 200 && (await T.get(P("garcia"), "/prestador/financeiro")).status === 200, "dono bloqueado");
    T.check("funcionário continua vendo o painel e a agenda", (await T.get(kaue, "/prestador")).status === 200 && (await T.get(kaue, "/prestador/agenda")).status === 200, "funcionário bloqueado no básico");
  });

  await cenario("8.2 Chat privado entre comprador e vendedor", async () => {
    const id = E.anuncios["carolina-Corolla"];
    const t = semTags((await T.get(C("anderson"), `/cliente/anuncios/${id}`)).html);
    T.check("um terceiro NÃO lê a conversa privada dos dois", !/Fecho em R\$ 96\.500|aceita troca por um Polo/.test(t), "conversa visível");
    const c = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${id}`)).html);
    T.check("o comprador continua vendo a própria conversa", /Fecho em R\$ 96\.500/.test(c) && /troca por um Polo/.test(c), "sumiu a conversa");
    const v = semTags((await T.get(C("carolina"), `/cliente/anuncios/${id}`)).html);
    T.check("o vendedor vê as conversas dos interessados", /troca por um Polo/.test(v), "vendedor sem conversa");
    await T.enviar(C("anderson"), `/cliente/anuncios/${id}`, { tem: ["texto", "proposta"] }, { set: { texto: "Tenho interesse também, aceita 90 mil?", proposta: 90000 } });
    await T.enviar(C("carolina"), `/cliente/anuncios/${id}`, { tem: ["texto", "para"] }, { set: { texto: "Anderson, o mínimo é 95 mil.", para: E.clientes.anderson } });
    const rod = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${id}`)).html);
    T.check("Rodrigo não vê a conversa do Anderson com a vendedora", !/aceita 90 mil|mínimo é 95 mil/.test(rod), "vazou conversa do Anderson");
    const and = semTags((await T.get(C("anderson"), `/cliente/anuncios/${id}`)).html);
    T.check("Anderson vê a resposta que recebeu e não a do Rodrigo", /mínimo é 95 mil/.test(and) && !/Fecho em R\$ 96\.500/.test(and), "visão do Anderson errada");
  });

  await cenario("8.3 Placa e anúncio duplicados, data no passado, taxa negativa", async () => {
    const placa = q1("SELECT placa FROM veiculos WHERE encerrado = 0 ORDER BY id LIMIT 1").placa;
    const antes = q1("SELECT COUNT(*) n FROM veiculos").n;
    await T.enviar(C("felipe"), "/cliente/veiculos/novo", { tem: ["placa", "marca"] }, { set: { placa: placa.toLowerCase().replace(/(...)/, "$1-"), marca: "Fiat", modelo: "Uno", ano: 2015, km: 1000 } });
    T.check("mesma placa (mesmo com hífen/minúscula) não pode ser cadastrada de novo", q1("SELECT COUNT(*) n FROM veiculos").n === antes, "duplicou");
    const an = q1("SELECT veiculo_id v, vendedor_id c FROM anuncios WHERE status = 'ativo' AND vendedor_id IN (" + Object.values(E.clientes).join(",") + ") ORDER BY id LIMIT 1");
    const cli = Object.entries(E.clientes).find(([, id]) => id === an.c)[0];
    const nAn = q1("SELECT COUNT(*) n FROM anuncios").n;
    await T.enviar(C(cli), "/cliente/vender", { tem: ["veiculo_id", "preco"] }, { set: { veiculo_id: an.v, preco: 50000, descricao: "duplicado" } });
    T.check("carro que já tem anúncio ativo não pode ser anunciado de novo", q1("SELECT COUNT(*) n FROM anuncios").n === nAn, "duplicou");
    const original = cfg("taxa_app_cliente");
    await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set: { taxa_app_cliente: -0.5 } });
    T.check("taxa negativa é barrada", cfg("taxa_app_cliente") === original, "valor agora " + cfg("taxa_app_cliente"));
    await T.enviar(T.admin(), "/admin/regras", { tem: ["taxa_app_cliente"] }, { set: { taxa_app_cliente: 7 } });
    T.check("taxa acima de 100% (fração maior que 1) é barrada", cfg("taxa_app_cliente") === original, "valor agora " + cfg("taxa_app_cliente"));
    const veic = q1("SELECT id FROM veiculos WHERE cliente_id = ? AND encerrado = 0 LIMIT 1", E.clientes.felipe);
    if (veic) {
      const ontem = new Date(Date.now() - 2 * 86400e3).toISOString().slice(0, 10);
      const nOs = q1("SELECT COUNT(*) n FROM ordens").n;
      await T.enviar(C("felipe"), `/cliente/prestadores/${E.prestadores.garcia}`, { tem: ["data_agendada", "veiculo_id"] }, { set: { veiculo_id: veic.id, data_agendada: ontem, tipo: "corretiva", descricao: "teste data passada" } });
      T.check("agendar numa data que já passou é barrado", q1("SELECT COUNT(*) n FROM ordens").n === nOs, "criou OS no passado");
    }
  });

  await cenario("8.4 Cliente faltou, perfil, catálogo, comparador, busca, coordenadas", async () => {
    // acha (ou prepara) uma OS ainda sem entrada, marcada para dois dias atrás
    const w2 = abrir();
    let o = q1("SELECT id FROM ordens WHERE status IN ('confirmada','orcamento_enviado','orcamento_aprovado') AND tipo <> 'emergencia' AND prestador_id = ? ORDER BY id DESC LIMIT 1", E.prestadores.garcia);
    if (!o) { o = q1("SELECT id FROM ordens WHERE prestador_id = ? AND tipo <> 'emergencia' ORDER BY id DESC LIMIT 1", E.prestadores.garcia); w2.prepare("UPDATE ordens SET status='confirmada', pagamento='nenhum' WHERE id = ?").run(o.id); }
    w2.prepare("UPDATE ordens SET data_agendada = ? WHERE id = ?").run(new Date(Date.now() - 2 * 86400e3).toISOString().slice(0, 10), o.id);
    w2.close();
    let r = await T.enviar(P("garcia"), `/prestador/os/${o.id}`, { btn: "Cliente faltou" }, {});
    T.check("prestador registra que o cliente faltou (pedido cancelado)", r.ok && q1("SELECT status s FROM ordens WHERE id = ?", o.id).s === "cancelada", r.erro);
    T.check("a falta fica escrita na OS", /não compareceu/.test(q1("SELECT observacao_prestador o FROM ordens WHERE id = ?", o.id).o || ""), "sem observação");

    r = await T.enviar(P("garcia"), "/prestador/perfil", { tem: ["valor_hora", "descricao"] }, { set: { valor_hora: 145, descricao: "Oficina multimarcas em Blumenau desde 2004.", especialidades: "Injeção eletrônica, Suspensão, Freios" } });
    const pf = q1("SELECT valor_hora v, descricao d, especialidades e FROM prestadores WHERE id = ?", E.prestadores.garcia);
    T.check("prestador define valor da hora, descrição e especialidades pela tela", pf.v === 145 && /desde 2004/.test(pf.d) && JSON.parse(pf.e).length === 3, JSON.stringify(pf));

    const ap = E.prestadores.autopecas; const n0 = q1("SELECT COUNT(*) n FROM pecas WHERE autopeca_id = ?", ap).n;
    r = await T.enviar(P("autopecas"), "/prestador/catalogo", { tem: ["familia", "preco"], btn: "Cadastrar" }, { set: { familia: "Filtro de óleo", linha: "economica", marca: "Mann Filter", codigo: "W 712/95", preco: 31.9, garantia_meses: 6, estoque: 40, prazo_dias: 1 } });
    T.check("autopeça cadastra uma peça no catálogo pela tela", r.ok && q1("SELECT COUNT(*) n FROM pecas WHERE autopeca_id = ?", ap).n === n0 + 1, r.erro);
    const pid = q1("SELECT id FROM pecas WHERE autopeca_id = ? ORDER BY id DESC LIMIT 1", ap).id;
    await T.enviar(P("autopecas"), "/prestador/catalogo", { tem: ["peca_id"], valor: String(pid) }, { set: { preco: 29.9, estoque: 35 } });
    const pp = q1("SELECT preco, estoque FROM pecas WHERE id = ?", pid);
    T.check("autopeça edita preço e estoque de uma peça", pp.preco === 29.9 && pp.estoque === 35, JSON.stringify(pp));
    T.check("quem não é autopeça não abre o catálogo", (await T.get(P("garcia"), "/prestador/catalogo")).status !== 200, "oficina abriu o catálogo");

    const cmp = semTags((await T.get(P("garcia"), "/prestador/compras?familia=" + encodeURIComponent("Filtro de óleo"))).html);
    T.check("comparador mostra o nome da autopeça parceira de cada oferta (e a menor de várias)", /Sul Brasil|menor de/.test(cmp), "sem nome de loja");

    const veic = q1("SELECT id FROM veiculos WHERE cliente_id = ? ORDER BY id LIMIT 1", E.clientes.mariana).id;
    const b = semTags((await T.get(C("mariana"), `/cliente/buscar?q=insulfilm&veiculo=${veic}`)).html);
    T.check('busca "insulfilm" sugere Insulfilm', /Entendi que você pode precisar de:.*Insulfilm/.test(b), "sem sugestão");
    const b2 = semTags((await T.get(C("mariana"), `/cliente/buscar?categoria=som_insulfilm&veiculo=${veic}`)).html);
    T.check("o atalho leva às empresas de som e insulfilm", /Insulfilm Express|Som & Film/.test(b2), "sem empresas");

    const cad = await T.enviar(null, "/cadastro", { tem: ["documento", "senha", "cidade"] }, { set: { nome: "Teste Coord Blumenau", telefone: "(47) 99000-1111", documento: D.cpf(7701), cidade: "Blumenau", senha: D.SENHA, confirma: D.SENHA } });
    const cl = q1("SELECT lat, lng FROM clientes WHERE nome = 'Teste Coord Blumenau' ORDER BY id DESC LIMIT 1");
    T.check("cliente de Blumenau recebe as coordenadas de Blumenau", cl && Math.abs(cl.lat - -26.9194) < 0.2, JSON.stringify(cl) + " " + (cad.erro || ""));
  });

  const rel = T.relatorio();
  console.log(`\n== Fase 8: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase8");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
