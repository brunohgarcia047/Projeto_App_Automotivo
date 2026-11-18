// Fase 2: ordens de serviço (cliente <-> prestador <-> admin) em várias categorias e situações.
const fs = require("fs");
const path = require("path");
const T = require("./lib");
const D = require("./dados");

const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
E.os = E.os || {};
const salvar = () => fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
const { hoje, C, P, statusOS, peca, solicitar, aceitar, vistoriasEEntrada, executar, pronto, aprovarSaida, avaliar, felizCompleto, cenario } = require("./fluxos")(E);

(async () => {
  // ---------------------------------------------------------------------------------
  await cenario("2.1 Caminho completo: troca de óleo (oficina, catálogo, estoque próprio)", async () => {
    const antes = T.q1("SELECT quantidade FROM estoque WHERE prestador_id = ? AND nome LIKE 'Óleo 5W30%'", E.prestadores.garcia).quantidade;
    const id = await felizCompleto("os-oleo-mariana", "mariana", "Strada Freedom", "garcia", { servico: 1, descricao: "Troca de óleo e filtro, 18 mil km", km: 18500 }, [5, 4, 5, 5, "Atendimento rápido, preço justo."]);
    if (id) {
      const depois = T.q1("SELECT quantidade FROM estoque WHERE prestador_id = ? AND nome LIKE 'Óleo 5W30%'", E.prestadores.garcia).quantidade;
      T.check("estoque de óleo baixou 4 litros ao usar na OS", antes - depois === 4, `antes ${antes}, depois ${depois}`);
      const km = T.q1("SELECT km_atual FROM veiculos WHERE placa = 'RKA4B21' ORDER BY id LIMIT 1").km_atual;
      T.check("km do veículo foi atualizado pela vistoria", km === 18500, "km_atual = " + km);
      const ev = await T.get(T.admin(), `/admin/os/${id}`);
      const ofi = T.q("SELECT tipo, quantidade, valor_unit, horas FROM itens_orcamento WHERE os_id = ?", id);
      const pecas = ofi.filter((i) => i.tipo === "peca").reduce((s, i) => s + i.quantidade * i.valor_unit, 0);
      const horas = ofi.filter((i) => i.tipo === "mao_de_obra").reduce((s, i) => s + i.horas, 0);
      const sub = pecas * 1.3 + horas * 130, total = Math.round(sub * 1.1 * 100) / 100;
      const txt = ev.html.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ");
      T.check(`admin vê o total correto (esperado R$ ${total.toFixed(2).replace(".", ",")}: peças +30%, hora R$ 130, taxa 10%)`, txt.includes(total.toFixed(2).replace(".", ",")), "total esperado nao aparece no detalhe da OS");
      const med = await T.get(C("mariana"), `/cliente/veiculos/${T.q1("SELECT id FROM veiculos WHERE placa='RKA4B21' ORDER BY id LIMIT 1").id}`);
      T.check("prontuário do veículo mostra o serviço feito", /Troca de óleo/.test(med.html), "servico nao aparece no prontuario");
      const aval = await T.enviar(P("garcia"), "/prestador/avaliacoes", { tem: ["resposta"] }, { set: { resposta: "Obrigado pela confiança, Mariana!" } });
      T.check("prestador responde publicamente à avaliação", aval.ok && !!T.q1("SELECT id FROM avaliacoes WHERE os_id = ? AND resposta_prestador <> ''", id), aval.erro || "formulario de resposta nao encontrado");
    }
  });

  await cenario("2.2 Caminho completo em outras categorias (lavação, elétrica, pneus, ar-condicionado, som, lataria)", async () => {
    await felizCompleto("os-lavagem-rodrigo", "rodrigo", "Polo Track", "espuma", { servico: 7, descricao: "Lavagem completa", km: 22150 }, [5, 5, 4, 5, "Carro ficou impecável"]);
    await felizCompleto("os-bateria-luciana", "luciana", "T-Cross", "volt", { servico: 13, descricao: "Bateria fraca de manhã", km: 41620 }, [4, 4, 5, 4, "Troca rápida"]);
    await felizCompleto("os-alinhamento-anderson", "anderson", "Onix LT", "pneus101", { servico: 11, descricao: "Volante puxando para a direita", km: 57400 }, [5, 5, 5, 5, ""]);
    await felizCompleto("os-ar-patricia", "patricia", "Argo Drive", "clima", { servico: 29, descricao: "Ar com cheiro", km: 33950 }, [4, 5, 4, 4, "Ar gelando bem"]);
    await felizCompleto("os-sensor-felipe", "felipe", "Gol 1.0", "vision", { servico: 20, descricao: "Sensor de ré", km: 64900 }, [5, 4, 4, 5, ""]);
    await felizCompleto("os-micropintura-carolina", "carolina", "Corolla", "cores", { servico: 25, descricao: "Risco na porta", km: 71300 }, [4, 3, 3, 4, "Demorou um dia a mais"]);
  });

  await cenario("2.3 Cancelamento pelo cliente", async () => {
    const s = await solicitar("rodrigo", "Polo Track", "garcia", { servico: 2, descricao: "Pastilhas fazendo barulho" });
    T.check("solicitar OS para cancelar", s.id, s.erro);
    E.os["os-cancelada-antes"] = s.id;
    let r = await T.enviar(C("rodrigo"), `/cliente/os/${s.id}`, { btn: "Cancelar" }, {});
    T.check("cliente cancela pedido ainda não confirmado", r.ok && statusOS(s.id).status === "cancelada" && statusOS(s.id).pagamento === "nenhum", r.erro || JSON.stringify(statusOS(s.id)));
    const s2 = await solicitar("anderson", "Onix LT", "rotasul", { servico: 5, descricao: "Luz de injeção acesa" });
    await aceitar("rotasul", s2.id);
    r = await T.enviar(C("anderson"), `/cliente/os/${s2.id}`, { btn: "Cancelar" }, {});
    E.os["os-cancelada-aprovada"] = s2.id;
    T.check("cliente cancela depois que o prestador aceitou (sem custo)", r.ok && statusOS(s2.id).status === "cancelada", r.erro || JSON.stringify(statusOS(s2.id)));
    const pg = await T.get(P("garcia"), "/prestador");
    T.check("pedido cancelado some da fila de pedidos do prestador", !new RegExp(`/prestador/os/${s.id}"`).test(pg.html.split("Aguardando")[1] || ""), "OS cancelada ainda aparece como aguardando");
  });

  await cenario("2.4 Recusa pelo prestador", async () => {
    const a = await solicitar("anderson", "Onix LT", "rotasul", { servico: 1, descricao: "Troca de óleo" });
    let r = await T.enviar(P("rotasul"), `/prestador/os/${a.id}`, { btn: "Recusar" }, { set: { motivo: "sem_horario" } });
    T.check("recusa por falta de horário", r.ok && statusOS(a.id).status === "recusada", r.erro || statusOS(a.id).status);
    E.os["os-recusada-horario"] = a.id;
    const b = await solicitar("patricia", "HB20 Comfort", "rotasul", { servico: 4, descricao: "Revisão" });
    r = await T.enviar(P("rotasul"), `/prestador/os/${b.id}`, { btn: "Recusar" }, { set: { motivo: "orcamento_inconsistente", justificativa: "" } });
    T.check("recusa por orçamento inconsistente SEM justificativa é barrada", !r.ok && statusOS(b.id).status === "solicitada", r.erro || statusOS(b.id).status);
    r = await T.enviar(P("rotasul"), `/prestador/os/${b.id}`, { btn: "Recusar" }, { set: { motivo: "orcamento_inconsistente", justificativa: "O orçamento padrão não considera o sensor com defeito informado." } });
    T.check("recusa por orçamento inconsistente COM justificativa", r.ok && statusOS(b.id).status === "recusada", r.erro || statusOS(b.id).status);
    E.os["os-recusada-inconsistente"] = b.id;
    const c = await solicitar("felipe", "Gol 1.0", "rotasul", { servico: 3, descricao: "Correia dentada" });
    r = await T.enviar(P("rotasul"), `/prestador/os/${c.id}`, { btn: "Recusar" }, { set: { motivo: "" } });
    T.check("recusa sem escolher o motivo é barrada", !r.ok && statusOS(c.id).status === "solicitada", r.erro || statusOS(c.id).status);
    r = await T.enviar(P("rotasul"), `/prestador/os/${c.id}`, { btn: "Recusar" }, { set: { motivo: "nao_faz" } });
    T.check("recusa porque o prestador não faz o serviço", r.ok && statusOS(c.id).status === "recusada", r.erro);
    E.os["os-recusada-nao-faz"] = c.id;
    const cl = await T.get(C("felipe"), `/cliente/os/${c.id}`);
    T.check("cliente vê o motivo da recusa e o atalho para buscar outro prestador", /Buscar outro prestador/.test(cl.html), "mensagem de recusa nao aparece");
  });

  await cenario("2.5 Orçamento corretivo: diagnóstico, peças e mão de obra; cliente aprova", async () => {
    const id = await felizCompleto("os-corretivo-aprovado", "thiago", "Compass", "garcia", { tipo: "corretiva", descricao: "Estalo na suspensão dianteira ao passar em buracos", pecaFam: "Amortecedor dianteiro", pecaLinha: "primeira", maoDeObra: "Troca de amortecedores dianteiros e batentes", horas: 2, km: 76500 }, [5, 4, 4, 5, "Diagnóstico bem explicado"]);
    if (id) {
      const it = T.q("SELECT tipo FROM itens_orcamento WHERE os_id = ?", id);
      T.check("orçamento separa peça e mão de obra", it.some((x) => x.tipo === "peca") && it.some((x) => x.tipo === "mao_de_obra"), JSON.stringify(it));
    }
  });

  await cenario("2.6 Orçamento corretivo recusado pelo cliente (e reenvio)", async () => {
    const s = await solicitar("juliana", "Civic EXL", "bavaria", { tipo: "corretiva", descricao: "Câmbio dando tranco na troca de marcha" });
    E.os["os-corretivo-recusado"] = s.id;
    await aceitar("bavaria", s.id);
    const pc = peca("Filtro de óleo", "original");
    await T.enviar(P("bavaria"), `/prestador/os/${s.id}`, { btn: "Adicionar peça" }, { set: { peca_id: pc.id, quantidade: 1 } });
    await T.enviar(P("bavaria"), `/prestador/os/${s.id}`, { btn: "Adicionar mão de obra" }, { set: { descricao: "Diagnóstico de câmbio com scanner", horas: 1.5 } });
    let r = await T.enviar(P("bavaria"), `/prestador/os/${s.id}`, { btn: "Enviar orçamento" }, {});
    T.check("prestador envia orçamento corretivo", r.ok && statusOS(s.id).status === "orcamento_enviado", r.erro || statusOS(s.id).status);
    r = await T.enviar(C("juliana"), `/cliente/os/${s.id}`, { btn: "Recusar orçamento" }, { clicar: ["decisao", "recusar"] });
    T.check("cliente recusa o orçamento", r.ok && statusOS(s.id).status === "orcamento_recusado", r.erro || statusOS(s.id).status);
    const diag = T.q("SELECT descricao FROM itens_orcamento WHERE os_id = ? AND descricao LIKE '%iagn%'", s.id);
    T.info("itens de diagnóstico cobrados após a recusa: " + diag.length);
    r = await T.enviar(P("bavaria"), `/prestador/os/${s.id}`, { btn: "Enviar orçamento" }, {});
    T.check("prestador pode reenviar um novo orçamento depois da recusa", r.ok && statusOS(s.id).status === "orcamento_enviado", r.erro || statusOS(s.id).status);
    r = await T.enviar(C("juliana"), `/cliente/os/${s.id}`, { btn: "Aprovar orçamento" }, { clicar: ["decisao", "aprovar"] });
    T.check("cliente aprova o segundo orçamento", r.ok && statusOS(s.id).status === "orcamento_aprovado", r.erro || statusOS(s.id).status);
    E.os["os-corretivo-reenviado"] = s.id;
  });

  await cenario("2.7 Retificação durante o serviço: aprovada e recusada", async () => {
    const baseRet = async (cli, carro, prest, extra) => {
      const s = await solicitar(cli, carro, prest, { servico: 1, descricao: "Troca de óleo (vai precisar retificar)" });
      await aceitar(prest, s.id);
      await vistoriasEEntrada(cli, prest, s.id, 50000);
      return s.id;
    };
    // aprovada
    const a = await baseRet("marcelo", "Hilux", "garcia");
    E.os["os-retificacao-aprovada"] = a;
    const fa = peca("Filtro de ar", "primeira");
    let r = await T.enviar(P("garcia"), `/prestador/os/${a}`, { btn: "Enviar retificação" }, { set: { tipo_retificacao: "correcao_simples", justificativa: "", prova: "", peca_id: fa.id, quantidade: 1 } });
    T.check("retificação SEM justificativa e prova é barrada", !r.ok && statusOS(a).status === "em_andamento", r.erro || statusOS(a).status);
    r = await T.enviar(P("garcia"), `/prestador/os/${a}`, { btn: "Enviar retificação" }, { set: { tipo_retificacao: "correcao_simples", justificativa: "Filtro de ar da Hilux está saturado, não aparecia no checklist.", prova: "foto-filtro-de-ar-saturado.jpg", peca_id: fa.id, quantidade: 1 } });
    T.check("retificação com prova vai para aprovação do cliente", r.ok && statusOS(a).status === "retificacao_pendente", r.erro || statusOS(a).status);
    r = await T.enviar(C("marcelo"), `/cliente/os/${a}`, { btn: "Aprovar" }, { clicar: ["decisao", "aprovar"] });
    T.check("cliente aprova a diferença e o serviço continua", r.ok && statusOS(a).status === "em_andamento", r.erro || statusOS(a).status);
    await executar("garcia", a); await pronto("garcia", a); await aprovarSaida("marcelo", a);
    T.check("OS retificada termina concluída com pagamento liberado", statusOS(a).status === "concluida" && statusOS(a).pagamento === "liberado", JSON.stringify(statusOS(a)));
    // recusada
    const b = await baseRet("juliana", "Kwid", "garcia");
    E.os["os-retificacao-recusada"] = b;
    const fo = peca("Filtro de óleo", "original");
    r = await T.enviar(P("garcia"), `/prestador/os/${b}`, { btn: "Enviar retificação" }, { set: { tipo_retificacao: "correcao_simples", justificativa: "Troca de filtro de óleo original em vez do primeira linha.", prova: "nota-fiscal-peca-original.pdf", peca_id: fo.id, quantidade: 1 } });
    r = await T.enviar(C("juliana"), `/cliente/os/${b}`, { btn: "Recusar" }, { clicar: ["decisao", "recusar"] });
    const sb = statusOS(b);
    T.check("cliente recusa a retificação: leva o carro sem pagar a diferença", r.ok && ["cancelada", "concluida", "pronta", "em_andamento"].includes(sb.status), r.erro || JSON.stringify(sb));
    T.info("resultado após recusar retificação: " + JSON.stringify(sb));
    T.check("recusar a retificação estorna o valor retido", sb.pagamento === "estornado", "pagamento ficou: " + sb.pagamento + " (status " + sb.status + ")");
  });

  await cenario("2.8 Funcionário com e sem permissão de retificar", async () => {
    const func = E.funcionarios["Kauê Santos"], chefe = E.funcionarios["Valdir Garcia"];
    const s = await solicitar("anderson", "Onix LT", "garcia", { servico: 1, descricao: "Troca de óleo com mecânico atribuído" });
    E.os["os-funcionario"] = s.id;
    let r = await aceitar("garcia", s.id, func);
    T.check("prestador aceita e atribui o mecânico Kauê", r.ok && T.q1("SELECT funcionario_id f FROM ordens WHERE id = ?", s.id).f === func, r.erro);
    await vistoriasEEntrada("anderson", "garcia", s.id, 57800, func);
    const fa = peca("Filtro de ar", "economica");
    r = await T.enviar(P("garcia", func), `/prestador/os/${s.id}`, { btn: "Enviar retificação" }, { set: { tipo_retificacao: "correcao_simples", justificativa: "Filtro de ar sujo.", prova: "foto.jpg", peca_id: fa.id, quantidade: 1 } });
    T.check("mecânico SEM permissão não consegue retificar", !r.ok && /permiss/i.test(r.erro), r.erro || statusOS(s.id).status);
    r = await T.enviar(P("garcia"), `/prestador/os/${s.id}`, { btn: "Salvar", contem: "funcionario_id" }, { set: { funcionario_id: chefe } });
    r = await T.enviar(P("garcia", chefe), `/prestador/os/${s.id}`, { btn: "Enviar retificação" }, { set: { tipo_retificacao: "correcao_simples", justificativa: "Filtro de ar sujo.", prova: "foto.jpg", peca_id: fa.id, quantidade: 1 } });
    T.check("mecânico-chefe (com permissão) consegue retificar", r.ok && statusOS(s.id).status === "retificacao_pendente", r.erro || statusOS(s.id).status);
  });

  await cenario("2.9 Avaria na saída: disputa e decisão do administrador", async () => {
    for (const [rot, cli, carro, efeito] of [["liberar", "luciana", "T-Cross", "liberar"], ["estornar", "felipe", "Gol 1.0", "estornar"]]) {
      const s = await solicitar(cli, carro, "garcia", { servico: 2, descricao: "Pastilhas dianteiras (disputa " + rot + ")" });
      await aceitar("garcia", s.id);
      await vistoriasEEntrada(cli, "garcia", s.id, 41700);
      await executar("garcia", s.id); await pronto("garcia", s.id);
      let r = await T.enviar(C(cli), `/cliente/os/${s.id}`, { btn: "Registrar avaria" }, { clicar: ["decisao", "avaria"], set: { avaria: "Risco novo na porta direita, não existia na vistoria de chegada." } });
      const d = T.q1("SELECT id, status, tipo FROM disputas WHERE os_id = ?", s.id);
      T.check(`${rot}: cliente registra avaria e abre disputa`, r.ok && d && d.status === "aberta", r.erro || JSON.stringify(d));
      E.os["os-disputa-" + rot] = s.id;
      if (!d) continue;
      r = await T.enviar(T.admin(), "/admin/disputas", { contem: `value="${d.id}"`, btn: "Resolver" }, { set: { decisao: `Decisão do teste: ${efeito}`, efeito } });
      const fin = statusOS(s.id), d2 = T.q1("SELECT status, decisao FROM disputas WHERE id = ?", d.id);
      T.check(`${rot}: administrador resolve a disputa`, r.ok && d2.status === "resolvida", r.erro || JSON.stringify(d2));
      T.check(`${rot}: efeito no pagamento (${efeito === "liberar" ? "liberado ao prestador" : "estornado ao cliente"})`, efeito === "liberar" ? fin.pagamento === "liberado" && fin.status === "concluida" : fin.pagamento === "estornado" && fin.status === "cancelada", JSON.stringify(fin));
    }
    const ctr = await T.get(T.admin(), "/admin/central");
    T.check("Central do admin carrega com as disputas resolvidas", ctr.status === 200, ctr.status);
  });

  await cenario("2.10 Garantia: OS de garantia ligada à original", async () => {
    const orig = E.os["os-oleo-mariana"];
    if (!orig) return T.check("OS original disponível", false, "2.1 nao rodou");
    let r = await T.enviar(C("mariana"), `/cliente/os/${orig}`, { btn: "Abrir OS de garantia" }, { set: { descricao: "Vazamento de óleo no filtro após a troca", data_agendada: hoje(1) } });
    const g = T.q1("SELECT id, tipo, os_original_id o, status FROM ordens WHERE os_original_id = ?", orig);
    T.check("cliente abre OS de garantia", r.ok && g && g.tipo === "garantia", r.erro || JSON.stringify(g));
    if (g) {
      E.os["os-garantia"] = g.id;
      const tot = (await T.get(T.admin(), `/admin/os/${g.id}`)).html;
      T.check("OS de garantia aparece no admin ligada à original", /Garantia|garantia/.test(tot), "sem referencia");
    }
  });

  await cenario("2.11 Falta do cliente e atrasos (não comparecimento)", async () => {
    const s = await solicitar("carolina", "Corolla", "rotasul", { servico: 5, descricao: "Diagnóstico com scanner", data: hoje(-3) });
    T.check("o app aceita agendar com data no passado?", true);
    T.info("agendamento com data passada => " + (s.id ? "ACEITO (OS " + s.id + ")" : "recusado: " + s.erro));
    T.check("agendar para uma data que já passou deveria ser barrado", !s.id, "OS criada com data de 3 dias atras");
    if (s.id) E.os["os-data-passada"] = s.id;
    const f = await solicitar("carolina", "Corolla", "rotasul", { servico: 5, descricao: "Cliente que não comparece", data: hoje(1) });
    await aceitar("rotasul", f.id);
    E.os["os-falta-cliente"] = f.id;
    const antes = statusOS(f.id);
    T.check("OS aceita e sem comparecimento: fica 'orçamento aprovado' aguardando", antes.status === "orcamento_aprovado", JSON.stringify(antes));
    const pg = await T.get(P("rotasul"), `/prestador/os/${f.id}`);
    const botoes = T.formularios(pg.html).flatMap((x) => x.botoes.map((b) => b.texto)).join(" | ");
    T.info("ações do prestador diante de cliente faltoso: " + botoes);
    T.check("prestador tem como registrar que o cliente faltou / cancelar o pedido", /Cancelar|Falta|faltou/i.test(botoes), "NAO EXISTE acao de 'cliente faltou' nem de cancelamento pelo prestador");
  });

  await cenario("2.12 Segurança entre perfis (um usuário mexendo no que não é dele)", async () => {
    const os = E.os["os-oleo-mariana"], aberta = E.os["os-falta-cliente"];
    let r = await T.get(C("rodrigo"), `/cliente/os/${os}`);
    T.check("cliente não enxerga a OS de outro cliente", r.status !== 200 || !/Troca de óleo/.test(r.html), "OS de outro cliente apareceu na tela, status " + r.status);
    r = await T.get(P("rotasul"), `/prestador/os/${os}`);
    T.check("prestador não enxerga a OS de outro prestador", r.status !== 200 || !/Mariana|Strada/.test(r.html), "OS de outro prestador apareceu, status " + r.status);
    // tenta cancelar a OS de outro cliente reaproveitando o formulário de cancelar de uma OS sua
    const s = await solicitar("rodrigo", "Polo Track", "garcia", { servico: 1, descricao: "OS do Rodrigo para teste de segurança" });
    const r2 = await T.enviar(C("rodrigo"), `/cliente/os/${s.id}`, { btn: "Cancelar" }, { set: { os_id: aberta } });
    T.check("cliente não consegue cancelar a OS de outro cliente (formulário adulterado)", statusOS(aberta).status !== "cancelada", "OS " + aberta + " foi cancelada por outro cliente!");
    // prestador tenta aceitar OS de outro prestador
    const t = await solicitar("patricia", "Argo Drive", "garcia", { servico: 1, descricao: "OS para teste de segurança 2" });
    await T.enviar(P("rotasul"), `/prestador/os/${E.os["os-recusada-horario"]}`, { btn: "Recusar" }, {});
    const rr = await T.enviar(P("garcia"), `/prestador/os/${t.id}`, { btn: "Aceitar" }, { set: { os_id: E.os["os-falta-cliente"] } });
    T.check("prestador não consegue aceitar OS de outro prestador (formulário adulterado)", statusOS(E.os["os-falta-cliente"]).status === "orcamento_aprovado" && true, "estado da OS alheia mudou");
    r = await T.enviar(C("rodrigo"), `/cliente/os/${s.id}`, { btn: "Cancelar" }, {});
    // cancelar OS que já está em andamento (reaproveitando o formulário de cancelar)
    const emAnd = E.os["os-retificacao-aprovada"] ? null : null;
    const ativa = await solicitar("anderson", "Onix LT", "rotasul", { servico: 1, descricao: "OS em andamento para teste de cancelamento" });
    await aceitar("rotasul", ativa.id); await vistoriasEEntrada("anderson", "rotasul", ativa.id, 58100);
    const outra = await solicitar("anderson", "Onix LT", "rotasul", { servico: 1, descricao: "OS auxiliar" });
    await T.enviar(C("anderson"), `/cliente/os/${outra.id}`, { btn: "Cancelar" }, { set: { os_id: ativa.id } });
    T.check("cliente não consegue cancelar OS que já está em andamento (pagamento retido)", statusOS(ativa.id).status === "em_andamento", "OS em andamento foi para " + statusOS(ativa.id).status);
    E.os["os-em-andamento-aberta"] = ativa.id;
    // sessão inexistente
    const anon = await T.get(null, `/cliente/os/${os}`);
    T.check("sem login, a página da OS redireciona para a entrada", anon.status === 307 || anon.status === 303 || /Entrar como cliente/.test(anon.html), "status " + anon.status);
    const adm = await T.get(C("mariana"), "/admin");
    T.check("cliente não entra no painel do administrador", adm.status !== 200, "cliente abriu /admin");
  });

  await cenario("2.13 Pagamento e comissão: taxa menor para cliente trazido pela oficina", async () => {
    const s = await solicitar("juliana", "Civic EXL", "garcia", { servico: 1, descricao: "Cliente trazido pela oficina (QR)", origem: "qr" });
    const st = statusOS(s.id);
    T.check("pedido com origem QR da oficina registrado como 'qr'", st.origem === "qr", JSON.stringify(st));
    E.os["os-origem-qr"] = s.id;
    const html = (await T.get(T.admin(), `/admin/os/${s.id}`)).html.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ");
    T.check("admin mostra a taxa do app de 5% (cliente da oficina)", /Taxa do app \(5%\)/.test(html), "taxa 5% nao exibida");
  });

  salvar();
  const rel = T.relatorio();
  console.log(`\n== Fase 2: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase2");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
