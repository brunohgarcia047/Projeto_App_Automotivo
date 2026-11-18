// Passos reutilizáveis dos testes de ordem de serviço (cliente <-> prestador <-> admin).
const T = require("./lib");
module.exports = (E) => {
  const hoje = (d = 2) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const C = (ch) => T.cliente(E.clientes[ch]);
  const P = (ch, func) => T.prestador(E.prestadores[ch], func);
  const statusOS = (id) => T.q1("SELECT status, pagamento, saida_status, tipo, origem FROM ordens WHERE id = ?", id);
  const peca = (fam, linha) => T.q1("SELECT id, preco FROM pecas WHERE familia = ? AND linha = ? ORDER BY id LIMIT 1", fam, linha);

  // ---------- passos reutilizáveis ----------
  async function solicitar(cli, carro, prest, o) {
    const url = `/cliente/prestadores/${E.prestadores[prest]}${o.servico ? "?servico=" + o.servico : ""}`;
    const vid = await T.opcao(C(cli), url, { btn: "Agendar" }, "veiculo_id", carro);
    if (!vid) return { id: null, erro: "veiculo nao encontrado na lista: " + carro };
    const set = { veiculo_id: vid, tipo: o.tipo || "preventiva", data_agendada: o.data || hoje(), descricao: o.descricao || "Pedido de teste" };
    if (o.servico) set.servico_id = o.servico;
    if (o.linha) set.linha = o.linha;
    if (o.origem) set.origem = o.origem;
    const r = await T.enviar(C(cli), url, { btn: "Agendar" }, { set });
    const m = (r.location || "").match(/\/cliente\/os\/(\d+)/);
    return { id: m ? Number(m[1]) : null, erro: r.erro || (m ? "" : "sem OS: " + r.location), r };
  }
  const aceitar = async (prest, id, func) => {
    const opc = func ? { set: { funcionario_id: func } } : {};
    const r = await T.enviar(P(prest), `/prestador/os/${id}`, { btn: "Aceitar" }, opc);
    return /nao encontrado/.test(r.erro || "") ? T.enviar(P(prest), `/prestador/os/${id}`, { btn: "Confirmar" }, opc) : r;
  };
  const vistoriasEEntrada = async (cli, prest, id, km, func) => {
    if (statusOS(id).tipo === "emergencia") {
      const c = await T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Cheguei" }, { set: { prazo_dias: 1 } });
      return { a: { ok: true }, b: { ok: true }, c };
    }
    const a = await T.enviar(C(cli), `/cliente/os/${id}`, { btn: "Registrar minha vistoria" }, { set: { km, observacoes: "Vistoria de chegada (teste)" } });
    const b = await T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Registrar vistoria" }, { set: { km, observacoes: "Vistoria de entrada (teste)" } });
    const c = await T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Registrar entrada" }, { set: { prazo_dias: 1 } });
    return { a, b, c };
  };
  const executar = async (prest, id, func) => {
    const i = await T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Iniciar" }, { clicar: ["acao", "iniciar"] });
    const p = await T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Concluir" }, { clicar: ["acao", "parar"] });
    return { i, p };
  };
  const pronto = (prest, id, func) => T.enviar(P(prest, func), `/prestador/os/${id}`, { btn: "Serviço pronto" }, { set: { observacao: "Serviço concluído e testado (teste)" } });
  const aprovarSaida = (cli, id) => T.enviar(C(cli), `/cliente/os/${id}`, { btn: "Aprovar saída" }, { clicar: ["decisao", "aprovar"] });
  const avaliar = (cli, id, n) => T.enviar(C(cli), `/cliente/os/${id}`, { btn: "Enviar avaliação" }, { set: { nota_atendimento: n[0], nota_preco: n[1], nota_prazo: n[2], nota_qualidade: n[3], comentario: n[4] || "" } });

  // Continua uma OS já criada até o fim (aceitar, orçamento, vistorias, entrada, serviço, saída, avaliação).
  async function seguir(rotulo, cli, prest, id, o, notas) {
    E.os[rotulo] = id;
    let r = { ok: true };
    if (statusOS(id).status === "solicitada") r = await aceitar(prest, id, o.func);
    else T.info(`${rotulo}: a OS ja nasceu "${statusOS(id).status}" (nao precisa aceitar)`);
    const st = statusOS(id);
    T.check(`${rotulo}: prestador aceita (orçamento aprovado/confirmada)`, r.ok && ["orcamento_aprovado", "confirmada"].includes(st.status), r.erro || st.status);
    if (st.status === "confirmada") {
      // sem orçamento automático: monta orçamento (peça da autopeça + mão de obra) e o cliente aprova
      if (o.pecaFam) { const pc = peca(o.pecaFam, o.pecaLinha || "primeira"); await T.enviar(P(prest), `/prestador/os/${id}`, { btn: "Adicionar peça" }, { set: { peca_id: pc.id, quantidade: 1 } }); }
      await T.enviar(P(prest), `/prestador/os/${id}`, { btn: "Adicionar mão de obra" }, { set: { descricao: o.maoDeObra || "Mão de obra do serviço", horas: o.horas || 1 } });
      r = await T.enviar(P(prest), `/prestador/os/${id}`, { btn: "Enviar orçamento" }, {});
      T.check(`${rotulo}: prestador envia orçamento`, r.ok && statusOS(id).status === "orcamento_enviado", r.erro || statusOS(id).status);
      r = await T.enviar(C(cli), `/cliente/os/${id}`, { btn: "Aprovar orçamento" }, { clicar: ["decisao", "aprovar"] });
      T.check(`${rotulo}: cliente aprova o orçamento`, r.ok && statusOS(id).status === "orcamento_aprovado", r.erro || statusOS(id).status);
    }
    const ve = await vistoriasEEntrada(cli, prest, id, o.km || 30000, o.func);
    T.check(`${rotulo}: vistorias (cliente e oficina) e entrada do veículo`, (ve.a.ok || o.semVistoriaCliente) && (ve.b.ok || o.emergencia) && ve.c.ok, [ve.a.erro, ve.b.erro, ve.c.erro].filter(Boolean).join(" | "));
    const sEnt = statusOS(id);
    T.check(`${rotulo}: pagamento retido ao entrar`, sEnt.status === "em_andamento" && sEnt.pagamento === "retido", JSON.stringify(sEnt));
    const ex = await executar(prest, id, o.func);
    T.check(`${rotulo}: cronômetro iniciado e parado`, ex.i.ok && ex.p.ok && !!T.q1("SELECT cronometro_inicio ci, cronometro_fim cf FROM ordens WHERE id = ? AND cronometro_inicio IS NOT NULL AND cronometro_fim IS NOT NULL", id), ex.i.erro || ex.p.erro);
    r = await pronto(prest, id, o.func);
    T.check(`${rotulo}: serviço pronto (aguarda aprovação da saída)`, r.ok && statusOS(id).status === "pronta", r.erro || statusOS(id).status);
    r = await aprovarSaida(cli, id);
    const fim = statusOS(id);
    T.check(`${rotulo}: cliente aprova a saída, OS concluída e pagamento liberado`, r.ok && fim.status === "concluida" && fim.pagamento === "liberado", r.erro || JSON.stringify(fim));
    if (notas) {
      r = await avaliar(cli, id, notas);
      T.check(`${rotulo}: avaliação gravada (${notas[0]}/${notas[1]}/${notas[2]}/${notas[3]})`, r.ok && !!T.q1("SELECT id FROM avaliacoes WHERE os_id = ?", id), r.erro);
    }
    return id;
  }

  // Fluxo feliz completo: solicita e segue até o fim, verificando cada etapa.
  async function felizCompleto(rotulo, cli, carro, prest, o, notas) {
    const s = await solicitar(cli, carro, prest, o);
    if (!T.check(`${rotulo}: solicitar`, s.id, s.erro)) return null;
    E.os[rotulo] = s.id;
    T.check(`${rotulo}: nasce como "solicitada"`, statusOS(s.id).status === "solicitada", JSON.stringify(statusOS(s.id)));
    return seguir(rotulo, cli, prest, s.id, o, notas);
  }

  const FILTRO = process.argv.slice(2);
  async function cenario(nome, fn) {
    if (FILTRO.length && !FILTRO.some((f) => nome.startsWith(f))) return;
    T.secao(nome);
    try { await fn(); } catch (e) { T.check(`${nome}: execução sem erro do robô`, false, e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : String(e)); }
  }


  return { hoje, C, P, statusOS, peca, solicitar, aceitar, vistoriasEEntrada, executar, pronto, aprovarSaida, avaliar, felizCompleto, seguir, cenario };
};
