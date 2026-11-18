// Fase 4: compra e venda de carros (anúncios, chat, laudos), estoque e compras do prestador, financeiro, avaliações, busca e dados do cliente.
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {}; E.extra = E.extra || {}; E.anuncios = E.anuncios || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, C, P, statusOS, solicitar, aceitar, seguir, cenario } = require("./fluxos")(E);
const ultimo = (sql, ...p) => T.q1(sql, ...p);
const veiculoDe = (cli, trecho) => ultimo("SELECT id FROM veiculos WHERE cliente_id = ? AND modelo LIKE ? ORDER BY id LIMIT 1", E.clientes[cli], `%${trecho}%`);
const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

async function publicar(cli, trecho, preco, descricao, defeitos = []) {
  const v = veiculoDe(cli, trecho);
  if (!v) return { erro: "veiculo nao encontrado " + trecho };
  const ja = ultimo("SELECT id FROM anuncios WHERE veiculo_id = ? AND status <> 'vendido' ORDER BY id DESC LIMIT 1", v.id);
  if (ja) { E.anuncios[`${cli}-${trecho}`] = ja.id; return { id: ja.id, jaExistia: true }; }
  const r = await T.enviar(C(cli), "/cliente/vender", { tem: ["preco"] }, { set: { veiculo_id: v.id, preco, descricao }, marcar: ["fotos_padrao", ...defeitos.map(() => null).filter(Boolean)] });
  const a = ultimo("SELECT id FROM anuncios WHERE veiculo_id = ? ORDER BY id DESC LIMIT 1", v.id);
  if (a) E.anuncios[`${cli}-${trecho}`] = a.id;
  return { id: a && a.id, r, erro: r.erro };
}

(async () => {
  await cenario("4.1 Venda de carros: anúncios de particulares e da garagem", async () => {
    const lista = [
      ["carolina", "Corolla", 98500, "Corolla XEi 2.0 2020, único dono, revisões na concessionária, pneus novos."],
      ["garagem", "Ka SE", 42900, "Ford Ka SE 1.0 2018, flex, completo, procedência garantida. Aceitamos troca e financiamos."],
      ["garagem", "S10", 138900, "S10 LT 2.8 Diesel 2019, 4x2, bancos de couro. Laudo cautelar disponível."],
      ["garagem", "Tera", 119900, "VW Tera Comfortline 2025, seminovo com 12 mil km, garantia de fábrica."],
      ["juliana", "Kwid", 52900, "Kwid Zen 1.0 2021, econômico, ótimo para cidade."],
      ["thiago", "Compass", 124000, "Compass Longitude 1.3 Turbo 2020, revisões em dia."],
    ];
    for (const [cli, trecho, preco, desc] of lista) {
      const a = await publicar(cli, trecho, preco, desc);
      T.check(`${cli} anuncia ${trecho} por R$ ${preco.toLocaleString("pt-BR")}`, a.id, a.erro);
    }
    // anúncio com defeitos declarados (oportunidade de repasse): Ka com defeitos
    const vKa = veiculoDe("garagem", "Ka");
    const aKa = ultimo("SELECT id, classificacao FROM anuncios WHERE veiculo_id = ? ORDER BY id DESC LIMIT 1", vKa.id);
    T.check("anúncio sem defeitos nasce como 'bom estado'", aKa && aKa.classificacao === "bom_estado", JSON.stringify(aKa));
    // anúncio de repasse (defeitos marcados): usa um carro novo cadastrado para isso
    const c = await T.enviar(C("marcelo"), "/cliente/veiculos/novo", { tem: ["placa"] }, { set: { placa: "RMF9R99", marca: "Volkswagen", modelo: "Saveiro Robust 1.6", ano: 2015, km: 168000, porte: "picape" } });
    const vSav = ultimo("SELECT id FROM veiculos WHERE placa = 'RMF9R99'");
    const pag = await T.get(C("marcelo"), "/cliente/vender");
    const form = T.formularios(pag.html).find((f) => f.campos.some((x) => x.nome === "preco"));
    const defs = form.campos.filter((x) => x.nome === "defeito").slice(0, 3).map((x) => x.valor);
    const fd = { veiculo_id: vSav.id, preco: 21900, descricao: "Saveiro 2015, aceita proposta. Precisa de reparos (veja os defeitos declarados). Ideal para repasse." };
    const base = await fetch(T.BASE + "/cliente/vender", { method: "GET", headers: { cookie: "sessao=" + encodeURIComponent(JSON.stringify(C("marcelo"))) } });
    // envia manualmente para marcar três defeitos
    const f2 = new FormData(); f2.append(form.aid, ""); Object.entries(fd).forEach(([k, v]) => f2.append(k, String(v))); f2.append("fotos_padrao", "on"); defs.forEach((d) => f2.append("defeito", d));
    const rr = await fetch(T.BASE + "/cliente/vender", { method: "POST", body: f2, headers: { cookie: "sessao=" + encodeURIComponent(JSON.stringify(C("marcelo"))) }, redirect: "manual" });
    const aSav = ultimo("SELECT id, classificacao, defeitos FROM anuncios WHERE veiculo_id = ? ORDER BY id DESC LIMIT 1", vSav.id);
    T.check("anúncio com defeitos declarados vira 'oportunidade de repasse'", rr.status < 400 && aSav && aSav.classificacao !== "bom_estado" && JSON.parse(aSav.defeitos).length === 3, JSON.stringify(aSav));
    if (aSav) { E.anuncios["marcelo-Saveiro"] = aSav.id; const det = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${aSav.id}`)).html); T.check("página do anúncio mostra os defeitos e o custo estimado de reparo", /Defeitos declarados/.test(det) && /R\$/.test(det), "sem lista de defeitos"); }
    // validações
    const v2 = veiculoDe("juliana", "Civic");
    let r = await T.enviar(C("juliana"), "/cliente/vender", { tem: ["preco"] }, { set: { veiculo_id: v2.id, preco: 0, descricao: "preço zero" } });
    T.check("anúncio com preço zero é barrado", !r.ok || !ultimo("SELECT id FROM anuncios WHERE veiculo_id = ? AND preco = 0", v2.id), r.erro || "anuncio com preco 0 criado");
    const vCor = veiculoDe("carolina", "Corolla");
    r = await T.enviar(C("carolina"), "/cliente/vender", { tem: ["preco"] }, { set: { veiculo_id: vCor.id, preco: 99000, descricao: "duplicado" } });
    const n = T.q("SELECT id FROM anuncios WHERE veiculo_id = ? AND status = 'ativo'", vCor.id).length;
    T.check("o mesmo carro não pode ter dois anúncios ativos", n === 1, `${n} anuncios ativos do mesmo Corolla`);
    const outro = await T.enviar(C("rodrigo"), "/cliente/vender", { tem: ["preco"] }, { set: { veiculo_id: vCor.id, preco: 50000, descricao: "anuncio de carro de outra pessoa" } });
    T.check("cliente não consegue anunciar o carro de outra pessoa", !T.q1("SELECT id FROM anuncios WHERE vendedor_id = ? AND veiculo_id = ?", E.clientes.rodrigo, vCor.id), "anuncio criado com carro alheio");
    salvar();
  });

  await cenario("4.2 Busca de carros à venda e filtros", async () => {
    const todos = semTags((await T.get(C("rodrigo"), "/cliente/anuncios")).html);
    T.check("lista mostra os carros anunciados (Corolla, Ka, S10, Tera)", /Corolla/.test(todos) && /Ka/.test(todos) && /S10/.test(todos) && /Tera/.test(todos), "falta carro na lista");
    const f1 = semTags((await T.get(C("rodrigo"), "/cliente/anuncios?q=corolla")).html);
    T.check("busca por modelo (corolla) filtra a lista", /Corolla/.test(f1) && !/S10/.test(f1), "filtro por modelo nao funcionou");
    const f2 = semTags((await T.get(C("rodrigo"), "/cliente/anuncios?ano=2025")).html);
    T.check("filtro por ano mínimo (2025) mostra só o Tera", /Tera/.test(f2) && !/Corolla/.test(f2) && !/Ka SE/.test(f2), "filtro por ano nao funcionou");
    const f3 = semTags((await T.get(C("rodrigo"), "/cliente/anuncios?km=20000")).html);
    T.check("filtro por km máximo (20 mil) mostra só carros com pouca quilometragem", /Tera/.test(f3) && !/S10/.test(f3), "filtro por km nao funcionou");
    const vazio = semTags((await T.get(C("rodrigo"), "/cliente/anuncios?q=ferrari")).html);
    T.check("busca sem resultado mostra mensagem de lista vazia", /Nenhum anúncio/.test(vazio), "sem mensagem de vazio");
  });

  await cenario("4.3 Negociação: chat e proposta entre comprador e vendedor", async () => {
    const id = E.anuncios["carolina-Corolla"];
    const pagina = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${id}`)).html);
    T.check("página do anúncio mostra o aviso anti-golpe", /anti-golpe/i.test(pagina), "aviso anti-golpe ausente");
    T.check("página do anúncio mostra 'Informações declaradas pelo vendedor'", /declaradas pelo vendedor/i.test(pagina), "aviso de informacao declarada ausente");
    let r = await T.enviar(C("rodrigo"), `/cliente/anuncios/${id}`, { tem: ["texto", "proposta"] }, { set: { texto: "Boa tarde, o carro aceita troca por um Polo 2024? Posso ver amanhã.", proposta: 94000 } });
    T.check("comprador envia mensagem com proposta (R$ 94.000)", r.ok && !!ultimo("SELECT id FROM mensagens WHERE anuncio_id = ? AND proposta_valor = 94000", id), r.erro);
    r = await T.enviar(C("carolina"), `/cliente/anuncios/${id}`, { tem: ["texto"], contem: "anuncio_id" }, { set: { texto: "Boa tarde! Não aceito troca. Fecho em R$ 96.500 à vista." } });
    T.check("vendedor responde no chat", r.ok && T.q("SELECT id FROM mensagens WHERE anuncio_id = ?", id).length === 2, r.erro);
    const ver = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${id}`)).html);
    T.check("comprador vê a resposta do vendedor", /Fecho em R\$ 96\.500/.test(ver), "resposta nao aparece");
    const terceiro = semTags((await T.get(C("anderson"), `/cliente/anuncios/${id}`)).html);
    T.check("um terceiro NÃO lê a conversa privada dos dois", !/Fecho em R\$ 96\.500|aceita troca por um Polo/.test(terceiro), "conversa privada visivel para terceiro");
    r = await T.enviar(C("rodrigo"), `/cliente/anuncios/${id}`, { tem: ["texto", "proposta"] }, { set: { texto: "", proposta: "" } });
    T.check("mensagem vazia é barrada", T.q("SELECT id FROM mensagens WHERE anuncio_id = ?", id).length === 2, "mensagem vazia gravada");
    r = await T.enviar(C("carolina"), `/cliente/anuncios/${E.anuncios["carolina-Corolla"]}`, { tem: ["texto"], contem: "anuncio_id" }, { set: { texto: "Mensagem a mim mesma" } });
    T.info("vendedor conversando sozinho no próprio anúncio => " + (r.ok ? "permitido" : "barrado"));
  });

  await cenario("4.4 Vistoria cautelar e condicionada: pedido, laudo do vistoriador e selo Certificado", async () => {
    const id = E.anuncios["carolina-Corolla"];
    const vId = ultimo("SELECT veiculo_id v FROM anuncios WHERE id = ?", id).v;
    const prest = E.prestadores.vistoria;
    // comprador pede condicionada
    let r = await T.enviar(C("rodrigo"), `/cliente/anuncios/${id}`, { btn: "Pedir vistoria condicionada" }, { set: { prestador_id: prest, data_agendada: hoje(2) } });
    let laudo = ultimo("SELECT id, resultado, tipo FROM laudos ORDER BY id DESC LIMIT 1");
    T.check("comprador pede vistoria condicionada à empresa parceira", r.ok && laudo && laudo.tipo === "condicionada" && laudo.resultado === "pendente", r.erro || JSON.stringify(laudo));
    const lCond = laudo.id;
    // vendedora pede cautelar
    r = await T.enviar(C("carolina"), `/cliente/anuncios/${id}`, { btn: "Pedir cautelar" }, { set: { prestador_id: prest, data_agendada: hoje(2) } });
    laudo = ultimo("SELECT id, resultado, tipo FROM laudos ORDER BY id DESC LIMIT 1");
    T.check("vendedora pede cautelar", r.ok && laudo.tipo === "cautelar" && laudo.resultado === "pendente", r.erro || JSON.stringify(laudo));
    const lCaut = laudo.id;
    const pg = await T.get(P("vistoria"), "/prestador/laudos");
    T.check("vistoriador vê os dois pedidos na agenda de laudos", T.formularios(pg.html).filter((f) => f.campos.some((c) => c.nome === "laudo_id")).length >= 2, "pedidos nao aparecem");
    // condicionada reprovada
    r = await T.enviar(P("vistoria"), "/prestador/laudos", { tem: ["laudo_id"], valor: String(lCond), btn: "Reprovar" }, { set: { observacoes: "Sinais de repintura no para-lama dianteiro direito e desgaste irregular dos pneus." }, clicar: ["resultado", "reprovado"] });
    T.check("vistoriador REPROVA a condicionada (observação)", r.ok && ultimo("SELECT resultado FROM laudos WHERE id = ?", lCond).resultado === "reprovado", r.erro || "resultado " + ultimo("SELECT resultado FROM laudos WHERE id = ?", lCond).resultado);
    // cautelar aprovada -> certificado
    r = await T.enviar(P("vistoria"), "/prestador/laudos", { tem: ["laudo_id"], valor: String(lCaut), btn: "Aprovar" }, { set: { observacoes: "Sem sinais de colisão, chassi e motor originais." }, clicar: ["resultado", "aprovado"] });
    T.check("vistoriador APROVA a cautelar", r.ok && ultimo("SELECT resultado FROM laudos WHERE id = ?", lCaut).resultado === "aprovado", r.erro);
    const v = ultimo("SELECT certificado FROM veiculos WHERE id = ?", vId);
    T.check("cautelar aprovada dá o selo Certificado ao veículo", v && v.certificado === 1, JSON.stringify(v));
    const an = ultimo("SELECT classificacao FROM anuncios WHERE id = ?", id);
    T.check("anúncio sobe para 'certificado' depois da cautelar", an.classificacao === "certificado", "classificacao: " + an.classificacao);
    const tela = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${id}`)).html);
    T.check("comprador vê o selo e os laudos na página do anúncio", /Certificado/i.test(tela), "sem selo na pagina");
  });

  await cenario("4.5 Status do anúncio: pausar, reativar e marcar como vendido", async () => {
    const id = E.anuncios["juliana-Kwid"];
    let r = await T.enviar(C("juliana"), `/cliente/anuncios/${id}`, { btn: "Pausar" }, { clicar: ["status", "pausado"] });
    T.check("vendedora pausa o anúncio", r.ok && ultimo("SELECT status FROM anuncios WHERE id = ?", id).status === "pausado", r.erro);
    const lista = semTags((await T.get(C("rodrigo"), "/cliente/anuncios")).html);
    T.check("anúncio pausado some da lista dos compradores", !/Kwid/.test(lista), "Kwid pausado continua na lista");
    r = await T.enviar(C("juliana"), `/cliente/anuncios/${id}`, { btn: "Reativar" }, { clicar: ["status", "ativo"] });
    T.check("vendedora reativa o anúncio", r.ok && ultimo("SELECT status FROM anuncios WHERE id = ?", id).status === "ativo", r.erro);
    r = await T.enviar(C("juliana"), `/cliente/anuncios/${id}`, { btn: "Marcar como vendido" }, { clicar: ["status", "vendido"] });
    T.check("vendedora marca como vendido", r.ok && ultimo("SELECT status FROM anuncios WHERE id = ?", id).status === "vendido", r.erro);
    const lista2 = semTags((await T.get(C("rodrigo"), "/cliente/anuncios")).html);
    T.check("anúncio vendido some da lista", !/Kwid/.test(lista2), "Kwid vendido continua na lista");
    r = await T.enviar(C("rodrigo"), `/cliente/anuncios/${E.anuncios["thiago-Compass"]}`, { btn: "Pausar" }, { clicar: ["status", "pausado"], set: { anuncio_id: E.anuncios["thiago-Compass"] } });
    T.check("quem não é o dono não vê/usa o botão de pausar anúncio alheio", ultimo("SELECT status FROM anuncios WHERE id = ?", E.anuncios["thiago-Compass"]).status === "ativo", "anuncio alheio foi pausado");
    // tentativa adulterada: comprador reaproveita formulário de outro anúncio dele
    const adulter = await T.enviar(C("juliana"), `/cliente/anuncios/${E.anuncios["juliana-Kwid"]}`, { btn: "Marcar como vendido" }, { clicar: ["status", "vendido"], set: { anuncio_id: E.anuncios["thiago-Compass"] } });
    T.check("formulário adulterado não altera o anúncio de outra pessoa", ultimo("SELECT status FROM anuncios WHERE id = ?", E.anuncios["thiago-Compass"]).status === "ativo", "Compass foi marcado como vendido por outra cliente!");
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 4a: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase4a");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
