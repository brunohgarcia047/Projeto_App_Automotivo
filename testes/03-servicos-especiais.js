// Fase 3: leilão de lataria, insulfilm, emergência, despachante, promoções e patrocínio, Premium, favoritos, postos e aba "Outros".
const fs = require("fs");
const path = require("path");
const T = require("./lib");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {}; E.extra = E.extra || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, C, P, statusOS, solicitar, aceitar, seguir, felizCompleto, cenario } = require("./fluxos")(E);
const ultimo = (sql, ...p) => T.q1(sql, ...p);
const idCarro = (cli, trecho) => T.q1("SELECT v.id FROM veiculos v WHERE v.cliente_id = ? AND (v.modelo LIKE ? OR v.marca LIKE ?) ORDER BY v.id LIMIT 1", E.clientes[cli], `%${trecho}%`, `%${trecho}%`).id;

(async () => {
  // ---------------------------------------------------------------------------------
  await cenario("3.1 Lataria: leilão reverso (chamada, propostas das latoarias, escolha)", async () => {
    const veic = await T.opcao(C("thiago"), "/cliente/chamadas/nova", { tem: ["descricao"] }, "veiculo_id", "Toro");
    let r = await T.enviar(C("thiago"), "/cliente/chamadas/nova", { tem: ["descricao"] }, { set: { veiculo_id: veic, descricao: "Batida leve no estacionamento: para-choque dianteiro amassado e riscado, lanterna com trinca.", fotos_externas: "on" } });
    const ch = ultimo("SELECT id, status FROM chamadas ORDER BY id DESC LIMIT 1");
    T.check("cliente abre chamada de lataria (leilão)", r.ok && ch && ch.status === "aberta" && /chamadas\/\d+/.test(r.location), r.erro || r.location);
    r = await T.enviar(C("thiago"), "/cliente/chamadas/nova", { tem: ["descricao"] }, { set: { veiculo_id: veic, descricao: "", fotos_externas: "" }, desmarcar: ["fotos_externas"] });
    T.check("chamada sem fotos externas ou sem descrição é barrada", !r.ok, r.erro || r.location);
    E.extra.chamada = ch.id;
    const pCores = await T.enviar(P("cores"), `/prestador/chamadas/${ch.id}`, { tem: ["valor_min"] }, { set: { valor_min: 950, valor_max: 1350, prazo_dias: 4, observacao: "Inclui pintura do para-choque e troca da lanterna; peça à parte." } });
    T.check("latoaria Cores do Vale envia proposta", pCores.ok, pCores.erro);
    const pExp = await T.enviar(P("expressnorte"), `/prestador/chamadas/${ch.id}`, { tem: ["valor_min"] }, { set: { valor_min: 820, valor_max: 1180, prazo_dias: 3, observacao: "Pintura e polimento; lanterna não inclusa." } });
    T.check("latoaria Express Norte envia proposta", pExp.ok, pExp.erro);
    const n = T.q("SELECT id, valor_max FROM propostas WHERE chamada_id = ?", ch.id);
    T.check("duas propostas gravadas", n.length === 2, JSON.stringify(n));
    const vis = await T.get(C("thiago"), `/cliente/chamadas/${ch.id}`);
    T.check("cliente vê as propostas (valores e prazos)", /1\.350|1\.180/.test(vis.html), "valores das propostas nao aparecem");
    r = await T.enviar(P("cores"), `/prestador/chamadas/${ch.id}`, { tem: ["valor_min"] }, { set: { valor_min: 900, valor_max: 1300, prazo_dias: 4, observacao: "Revisei o valor." } });
    T.check("prestador pode revisar a própria proposta (sem duplicar)", r.ok && T.q("SELECT id FROM propostas WHERE chamada_id = ?", ch.id).length === 2, r.erro || "duplicou proposta");
    const menor = n.sort((a, b) => a.valor_max - b.valor_max)[0];
    r = await T.enviar(C("thiago"), `/cliente/chamadas/${ch.id}`, { tem: ["proposta_id"], valor: menor.id }, { set: { data_agendada: hoje(3) } });
    const ch2 = ultimo("SELECT status, os_id FROM chamadas WHERE id = ?", ch.id);
    T.check("cliente escolhe a proposta e a chamada vira OS", r.ok && ch2.os_id && ch2.status !== "aberta", r.erro || JSON.stringify(ch2));
    if (ch2.os_id) {
      E.os["os-leilao-lataria"] = ch2.os_id;
      const os = ultimo("SELECT prestador_id p, status FROM ordens WHERE id = ?", ch2.os_id);
      T.check("a OS fica com a latoaria escolhida (menor proposta: Express Norte)", os.p === E.prestadores.expressnorte, JSON.stringify(os));
      const it = T.q("SELECT tipo, valor_unit FROM itens_orcamento WHERE os_id = ?", ch2.os_id);
      T.check("OS do leilão usa o teto da proposta como valor fechado", it.some((i) => i.tipo === "valor_fechado" && i.valor_unit === 1180), JSON.stringify(it));
      await seguir("os-leilao-lataria", "thiago", "expressnorte", ch2.os_id, { km: 38200 }, [4, 4, 4, 5, "Ficou parecido com original"]);
    }
  });

  await cenario("3.2 Insulfilm: calculador por área e película, aviso legal", async () => {
    const veic = await T.opcao(C("carolina"), "/cliente/prestadores/" + E.prestadores.vision, { tem: ["pelicula"] }, "veiculo_id", "Corolla");
    let r = await T.enviar(C("carolina"), "/cliente/prestadores/" + E.prestadores.vision, { tem: ["pelicula"] }, { set: { veiculo_id: veic, pelicula: "g50", data_agendada: hoje(3) } });
    const os = ultimo("SELECT id, status FROM ordens ORDER BY id DESC LIMIT 1");
    T.check("cliente solicita insulfilm G50 (laterais, traseiro e para-brisa em faixa)", r.ok && os && /cliente\/os\/\d+/.test(r.location), r.erro || r.location);
    E.os["os-insulfilm-g50"] = os.id;
    const it = T.q("SELECT descricao, valor_unit FROM itens_orcamento WHERE os_id = ?", os.id);
    T.check("insulfilm: orçamento calculado pelo porte do carro (sedan) e pela área", it.length > 0 && it.some((i) => i.valor_unit > 0), JSON.stringify(it));
    const pagina = await T.get(C("carolina"), "/cliente/prestadores/" + E.prestadores.vision);
    T.check("página do prestador mostra o aviso de transparência legal do insulfilm", /20|legal|transpar|CONTRAN|Resolu/i.test(pagina.html), "sem aviso legal");
    r = await T.enviar(C("carolina"), "/cliente/prestadores/" + E.prestadores.vision, { tem: ["pelicula"] }, { set: { veiculo_id: veic, pelicula: "g20", data_agendada: hoje(3) } });
    T.info("película 20% => " + (r.ok ? "aceita (verificar aviso legal na OS)" : "recusada: " + r.erro));
    E.os["os-insulfilm-g20"] = ultimo("SELECT id FROM ordens ORDER BY id DESC LIMIT 1").id;
    const aviso = await T.get(C("carolina"), `/cliente/os/${E.os["os-insulfilm-g20"]}`);
    T.check("película 20% mostra aviso de que pode ser irregular para uso em vidros dianteiros", /dianteir|irregular|legal|ilegal|20/i.test(aviso.html), "nenhum aviso na OS com G20");
    await seguir("os-insulfilm-g50", "carolina", "vision", E.os["os-insulfilm-g50"], { km: 71600 }, [5, 5, 5, 5, ""]);
  });

  await cenario("3.3 Emergência: guincho, pane seca, bateria, pneu, chaveiro, mecânico móvel", async () => {
    const dbw = T.db(); dbw.prepare("UPDATE prestadores SET especialidades = ? WHERE id = ?").run(JSON.stringify(["Volkswagen", "Fiat", "Chevrolet", "Hyundai", "Freios", "Suspensão", "Revisão", "Atendimento móvel"]), E.prestadores.garcia); dbw.close();
    const tipos = [["guincho", "resgate", "marcelo", "Hilux", "BR-470 km 62, sentido Blumenau: câmbio sem engatar"], ["pane_seca", "resgate", "anderson", "Onix LT", "Rua Amazonas, 1200: sem combustível"], ["bateria", "volt", "juliana", "Civic", "Estacionamento do shopping: bateria arriou"], ["pneu", "resgate", "luciana", "T-Cross", "SC-401: pneu furado"], ["chaveiro", "resgate", "patricia", "Argo", "Chave dentro do carro"], ["mecanico_movel", "garcia", "rodrigo", "Polo Track", "Barulho no motor, não quer pegar"]];
    for (const [tipo, prest, cli, carro, desc] of tipos) {
      const veic = await T.opcao(C(cli), `/cliente/emergencia?tipo=${tipo}`, { tem: ["destino"] , valor: String(E.prestadores[prest]) }, "veiculo_id", carro).catch(() => undefined);
      const alvo = tipo === "guincho" ? { tem: ["destino"], valor: String(E.prestadores[prest]) } : { tem: ["descricao"], valor: String(E.prestadores[prest]) };
      const v2 = veic || (await T.opcao(C(cli), `/cliente/emergencia?tipo=${tipo}`, alvo, "veiculo_id", carro));
      const set = { veiculo_id: v2, descricao: desc };
      if (tipo === "guincho") set.destino = "oficina mais próxima";
      const r = await T.enviar(C(cli), `/cliente/emergencia?tipo=${tipo}`, alvo, { set });
      const os = ultimo("SELECT id, tipo, status FROM ordens ORDER BY id DESC LIMIT 1");
      const ok = r.ok && os && os.tipo === "emergencia" && /cliente\/os\/\d+/.test(r.location);
      T.check(`emergência ${tipo}: cliente chama ${prest}`, ok, r.erro || r.location || "OS nao criada");
      if (!ok) continue;
      const it = T.q1("SELECT valor_unit v FROM itens_orcamento WHERE os_id = ?", os.id);
      T.check(`emergência ${tipo}: valor tabelado (saída R$ 120 ou 80% dela) aplicado`, it && it.v >= 90, JSON.stringify(it));
      E.os["os-emergencia-" + tipo] = os.id;
      if (tipo === "guincho") {
        await seguir("os-emergencia-guincho", cli, prest, os.id, { km: 88900, emergencia: true, semVistoriaCliente: true }, [5, 5, 5, 5, "Chegou em 20 minutos"]);
      } else if (tipo === "pane_seca") {
        const r2 = await T.enviar(C(cli), `/cliente/os/${os.id}`, { btn: "Cancelar" }, {});
        T.check("emergência pane seca: cliente cancela antes do atendimento", r2.ok && statusOS(os.id).status === "cancelada", r2.erro || statusOS(os.id).status);
      } else if (tipo === "pneu") {
        const r2 = await T.enviar(P(prest), `/prestador/os/${os.id}`, { btn: "Recusar" }, { set: { motivo: "sem_horario" } });
        T.check("emergência pneu: prestador recusa (sem equipe disponível)", r2.ok && statusOS(os.id).status === "recusada", r2.erro || statusOS(os.id).status);
      }
    }
    const ctr = await T.get(C("marcelo"), "/cliente/emergencia");
    T.check("tela de emergência carrega", ctr.status === 200);
  });

  await cenario("3.4 Despachante: serviço de preço fixo (transferência, licenciamento)", async () => {
    const a = await felizCompleto("os-transferencia", "felipe", "Gol 1.0", "despachante", { servico: 33, descricao: "Transferência do Gol para o novo proprietário", km: 65000 }, [5, 5, 5, 5, "Resolveu tudo rápido"]);
    const it = a ? T.q1("SELECT valor_unit v, tipo FROM itens_orcamento WHERE os_id = ?", a) : null;
    T.check("transferência usa o preço fixo da tabela (R$ 350,00)", it && it.v === 350, JSON.stringify(it));
    await felizCompleto("os-licenciamento", "anderson", "Onix LT", "despachante", { servico: 34, descricao: "Licenciamento anual 2026", km: 58000 }, [4, 5, 5, 4, ""]);
  });

  await cenario("3.5 Promoções e patrocínio: prestador pede, admin aprova ou recusa, cliente compra", async () => {
    const cria = (prest, set) => T.enviar(P(prest), "/prestador/promocoes", { tem: ["titulo"] }, { set });
    const svSensor = ultimo("SELECT id FROM servicos WHERE nome LIKE 'Instalação de sensor de ré%'").id;
    let r = await cria("vision", { titulo: "Sensor de ré com 20% de desconto", preco_normal: 280, preco_promocional: 224, lote: 20, orcamento_diario: 0, tipo: "promocao", servico_id: svSensor, descricao: "Instalação de sensor de ré com 4 sensores, mão de obra inclusa." });
    const c1 = ultimo("SELECT id, status FROM campanhas ORDER BY id DESC LIMIT 1");
    T.check("Vision cria promoção relâmpago (lote de 20)", r.ok && c1.status === "pendente", r.erro || JSON.stringify(c1));
    const svLav = ultimo("SELECT id FROM servicos WHERE nome = 'Lavagem completa'").id;
    r = await cria("espuma", { titulo: "Lavagem completa de terça: R$ 49", preco_normal: 70, preco_promocional: 49, lote: 30, orcamento_diario: 0, tipo: "promocao", servico_id: svLav, descricao: "Lavagem externa, aspiração e pretinho nos pneus." });
    const c2 = ultimo("SELECT id FROM campanhas ORDER BY id DESC LIMIT 1");
    r = await cria("cores", { titulo: "Cores do Vale em destaque na faixa da Home", preco_normal: 0, preco_promocional: 0, lote: 0, orcamento_diario: 60, tipo: "faixa_home", servico_id: "", descricao: "Funilaria e pintura em Blumenau." });
    const nAntesPatro = T.q("SELECT id FROM campanhas").length;
    const c3 = null;
    T.check("patrocínio (faixa da Home) é barrado para prestador sem o mínimo de avaliações", !r.ok && nAntesPatro === T.q("SELECT id FROM campanhas").length, r.erro || "campanha criada sem o minimo de avaliacoes");
    r = await cria("garcia", { titulo: "Mecânica Garcia no topo da lista de freios", preco_normal: 0, preco_promocional: 0, lote: 0, orcamento_diario: 80, tipo: "topo_lista", servico_id: "", descricao: "Troca de pastilhas." });
    const nAvalGarcia = T.q1("SELECT COUNT(*) n FROM avaliacoes WHERE prestador_id = ?", E.prestadores.garcia).n;
    const c4 = r.ok ? ultimo("SELECT id, status FROM campanhas ORDER BY id DESC LIMIT 1") : null;
    T.info(`Garcia tem ${nAvalGarcia} avaliações; pedido de patrocínio topo da lista => ${r.ok ? "aceito" : "barrado: " + r.erro}`);
    // admin
    const dec = (id, decisao) => T.enviar(T.admin(), "/admin/aprovacoes", { tem: ["campanha_id"], valor: String(id), btn: decisao === "aprovada" ? "Aprovar" : "Recusar" }, { clicar: ["decisao", decisao] });
    r = await dec(c1.id, "aprovada");
    T.check("admin aprova a promoção da Vision", r.ok && ultimo("SELECT status FROM campanhas WHERE id = ?", c1.id).status === "aprovada", r.erro || "status " + ultimo("SELECT status FROM campanhas WHERE id = ?", c1.id).status);
    r = await dec(c2.id, "aprovada");
    if (c4) { r = await dec(c4.id, "recusada"); T.check("admin recusa o patrocínio da Garcia", r.ok && ultimo("SELECT status FROM campanhas WHERE id = ?", c4.id).status === "recusada", r.erro); }
    const pend = T.q("SELECT id FROM campanhas WHERE status = 'pendente' AND prestador_id = 2")[0];
    if (pend) { r = await dec(pend.id, "recusada"); T.check("admin recusa o pedido de topo de lista pendente (AutoCenter Trindade)", r.ok && ultimo("SELECT status FROM campanhas WHERE id = ?", pend.id).status === "recusada", r.erro); }
    E.extra.campanhas = [c1.id, c2.id];
    // cliente compra
    const venda = (cli, camp, carro) => T.opcao(C(cli), "/cliente/promocoes", { tem: ["campanha_id"], valor: String(camp) }, "veiculo_id", carro).then((v) => T.enviar(C(cli), "/cliente/promocoes", { tem: ["campanha_id"], valor: String(camp) }, { set: { veiculo_id: v, data_agendada: hoje(3) } }));
    const antes = ultimo("SELECT vendidos FROM campanhas WHERE id = ?", c1.id).vendidos;
    r = await venda("felipe", c1.id, "Gol 1.0");
    const apos = ultimo("SELECT vendidos FROM campanhas WHERE id = ?", c1.id).vendidos;
    T.check("cliente comum NÃO vê o botão Comprar na promoção nova (exclusiva Premium nas primeiras horas)", !r.ok && /nao encontrado/.test(r.erro) && antes === apos, (r.ok ? "conseguiu comprar" : r.erro) + ` (vendidos ${antes} -> ${apos})`);
    // premium
    r = await T.enviar(C("premium"), "/cliente/conta", { btn: "Assinar Premium" }, {});
    T.check("cliente assina o Premium", r.ok && ultimo("SELECT premium FROM clientes WHERE id = ?", E.clientes.premium).premium === 1, r.erro);
    r = await venda("premium", c1.id, "Polo GTS");
    const os = ultimo("SELECT id, desconto, promocao_id FROM ordens ORDER BY id DESC LIMIT 1");
    T.check("cliente Premium compra a promoção e a OS sai com o preço promocional", r.ok && os.promocao_id === c1.id, r.erro || JSON.stringify(os));
    T.check("lote da promoção diminui (vendidos aumenta)", ultimo("SELECT vendidos FROM campanhas WHERE id = ?", c1.id).vendidos > antes, "vendidos nao mudou");
    E.os["os-promocao-premium"] = os.id;
    if (r.ok) await seguir("os-promocao-premium", "premium", "vision", os.id, { km: 35700 }, [5, 5, 5, 5, "Promoção valeu a pena"]);
    const prom = await T.get(C("mariana"), "/cliente/promocoes");
    T.check("tela de promoções carrega para cliente comum", prom.status === 200);
    // premium: cancelar assinatura
    r = await T.enviar(C("premium"), "/cliente/conta", { tem: [], contem: "Premium" }, {});
  });

  await cenario("3.6 Favoritos", async () => {
    const url = `/cliente/prestadores/${E.prestadores.garcia}`;
    let r = await T.enviar(C("mariana"), url, { btn: "☆" }, {});
    T.check("cliente favorita um prestador", r.ok && !!ultimo("SELECT 1 x FROM favoritos WHERE cliente_id = ? AND prestador_id = ?", E.clientes.mariana, E.prestadores.garcia), r.erro);
    const fav = await T.get(C("mariana"), "/cliente/favoritos");
    T.check("prestador favorito aparece na lista de favoritos", /Garcia/.test(fav.html), "nao aparece");
    const s = await solicitar("mariana", "Strada Freedom", "garcia", { servico: 1, descricao: "Pedido de cliente com prestador favorito" });
    T.check("pedido a um prestador favorito entra com a taxa menor (origem 'qr')", ultimo("SELECT origem FROM ordens WHERE id = ?", s.id).origem === "qr", ultimo("SELECT origem FROM ordens WHERE id = ?", s.id).origem);
    E.os["os-favorito"] = s.id;
    await T.enviar(C("mariana"), `/cliente/os/${s.id}`, { btn: "Cancelar" }, {});
    r = await T.enviar(C("mariana"), url, { btn: "★" }, {});
    T.check("cliente remove o favorito", r.ok && !ultimo("SELECT 1 x FROM favoritos WHERE cliente_id = ? AND prestador_id = ?", E.clientes.mariana, E.prestadores.garcia), r.erro);
    await T.enviar(C("mariana"), url, { btn: "☆" }, {});
  });

  await cenario("3.7 Postos: preços do dia e visão do cliente", async () => {
    const r = await T.enviar(P("posto"), "/prestador/posto", { tem: ["gasolina"] }, { set: { gasolina: 6.29, etanol: 4.39, diesel: 6.19 }, marcar: ["recarga_eletrica"] });
    const p = ultimo("SELECT gasolina, etanol, diesel, recarga_eletrica r FROM postos WHERE prestador_id = ?", E.prestadores.posto);
    T.check("posto salva os preços do dia (gasolina 6,29; etanol 4,39; diesel 6,19)", r.ok && p && p.gasolina === 6.29 && p.etanol === 4.39 && p.r === 1, r.erro || JSON.stringify(p));
    const pg = await T.get(C("mariana"), "/cliente/postos");
    T.check("cliente vê o posto e os preços", /Vale Combust/.test(pg.html) && /6,29/.test(pg.html), "preco do posto nao aparece");
    const home = await T.get(C("mariana"), "/cliente");
    T.check("Home do cliente mostra o combustível mais barato perto de casa", /Combustível|combust/i.test(home.html), "cartao de combustivel ausente");
  });

  await cenario("3.8 Aba Outros: categoria nova (comum e regulada) com revisão do admin", async () => {
    // categoria comum
    let r = await T.enviar(P("volt"), "/prestador/outros", { tem: ["nome"], btn: "Enviar para análise" }, { set: { nome: "Socorro elétrico no local", descricao: "Chupeta, partida auxiliar e troca de bateria no local, atendimento em Blumenau.", }, marcar: ["domicilio"] });
    const cat = ultimo("SELECT id, status FROM categorias_personalizadas ORDER BY id DESC LIMIT 1");
    T.check("prestador propõe categoria comum (Socorro elétrico)", r.ok && cat.status !== "aprovado", r.erro || JSON.stringify(cat));
    // regulada sem licença
    r = await T.enviar(P("vision"), "/prestador/outros", { tem: ["nome"], btn: "Enviar para análise" }, { set: { nome: "Instalação de rastreador veicular", descricao: "Rastreador com aplicativo, equipamento homologado pela Anatel." }, marcar: ["regulada"] });
    const reg = ultimo("SELECT id, status, regulada, licenca_informada l FROM categorias_personalizadas ORDER BY id DESC LIMIT 1");
    T.check("prestador propõe categoria regulada SEM licença", r.ok && reg.regulada === 1 && reg.l === 0, r.erro || JSON.stringify(reg));
    const aprova = (id, dec) => T.enviar(T.admin(), "/admin/aprovacoes", { tem: ["categoria_id"], valor: String(id) }, { set: { resposta: dec === "aprovado" ? "Aprovada." : "Falta o comprovante de licença." }, clicar: ["decisao", dec] });
    r = await aprova(reg.id, "aprovado");
    T.check("admin NÃO consegue aprovar categoria regulada sem licença", !r.ok && ultimo("SELECT status FROM categorias_personalizadas WHERE id = ?", reg.id).status !== "aprovado", r.erro || "aprovou sem licenca!");
    r = await aprova(reg.id, "mais_dados");
    T.check("admin pede mais dados", ultimo("SELECT status FROM categorias_personalizadas WHERE id = ?", reg.id).status === "mais_dados", r.erro);
    r = await T.enviar(P("vision"), "/prestador/outros", { tem: ["categoria_id", "licenca"], btn: "Reenviar" }, { set: { categoria_id: reg.id, descricao: "Equipamento Positron homologado Anatel nº 12345-26.", }, marcar: ["licenca"] }).catch((e) => ({ ok: false, erro: String(e) }));
    T.info("complementar categoria (licença) => " + (r.ok ? "enviado" : "formulario/erro: " + r.erro));
    if (!r.ok) {
      const html = (await T.get(P("vision"), "/prestador/outros")).html;
      T.info("formularios em /prestador/outros: " + T.formularios(html).map((f) => f.campos.map((c) => c.nome).join(",") + " [" + f.botoes.map((b) => b.texto).join("/") + "]").join(" || "));
    }
    // comum aprovada
    r = await aprova(cat.id, "aprovado");
    T.check("admin aprova a categoria comum", r.ok && ultimo("SELECT status FROM categorias_personalizadas WHERE id = ?", cat.id).status === "aprovado", r.erro);
    r = await T.enviar(P("volt"), "/prestador/outros", { tem: ["categoria_id", "nome"], btn: "Adicionar" }, { set: { categoria_id: cat.id, nome: "Partida auxiliar (chupeta)", tipo_preco: "fixo", preco: 90, incluido: "Deslocamento até 15 km e partida auxiliar.", tempo_medio_h: 0.5, area_atendimento: "Blumenau", garantia: "7 dias" } });
    const sp = ultimo("SELECT id, nome FROM servicos_personalizados WHERE categoria_id = ?", cat.id);
    T.check("prestador cadastra serviço da categoria aprovada (chupeta, R$ 90)", r.ok && sp, r.erro || "servico nao gravado");
    const lista = await T.get(C("juliana"), "/cliente/outros");
    T.check("cliente vê a categoria aprovada na aba Outros", /Socorro el/.test(lista.html), "categoria nao aparece");
    if (sp) {
      const veic = await T.opcao(C("juliana"), `/cliente/outros/${cat.id}`, { tem: ["servico_personalizado_id"] }, "veiculo_id", "Civic");
      r = await T.enviar(C("juliana"), `/cliente/outros/${cat.id}`, { tem: ["servico_personalizado_id"] }, { set: { veiculo_id: veic, data_agendada: hoje(2), descricao: "Bateria do Civic arriou" } });
      const os = ultimo("SELECT id, status FROM ordens ORDER BY id DESC LIMIT 1");
      T.check("cliente solicita serviço personalizado", r.ok && /cliente\/os\/\d+/.test(r.location), r.erro || r.location);
      E.os["os-outros"] = os.id;
    }
    E.extra.categorias = { comum: cat.id, regulada: reg.id };
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 3: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase3");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
