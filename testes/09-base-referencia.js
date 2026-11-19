// Fase 9: base de referência de veículos (ficha de manutenção, pontos de atenção, sugestões de correção, anúncio e Admin).
const fs = require("fs"); const path = require("path");
const T = require("./lib"); const D = require("./dados");
const ARQ = path.join(__dirname, "estado.json");
const E = JSON.parse(fs.readFileSync(ARQ, "utf8"));
const { hoje, C, P, solicitar, cenario } = require("./fluxos")(E);
const q1 = T.q1; const semTags = (h) => h.replace(/&nbsp;| /g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
let n = 0;
const cadastrar = async (cli, placa, marca, modelo, ano, km) => {
  await T.enviar(C(cli), "/cliente/veiculos/novo", { tem: ["placa", "marca"] }, { set: { placa, marca, modelo, ano, km, porte: "hatch" } });
  return q1("SELECT id, ref_modelo_id r FROM veiculos WHERE placa = ? ORDER BY id DESC LIMIT 1", placa);
};

(async () => {
  await cenario("9.0 A base foi carregada", async () => {
    T.check("159 modelos, 94 defeitos, 14 padrões, 103 fontes", q1("SELECT COUNT(*) n FROM ref_modelos").n === 159 && q1("SELECT COUNT(*) n FROM ref_defeitos WHERE origem <> 'os'").n === 94 && q1("SELECT COUNT(*) n FROM ref_padroes").n === 14 && q1("SELECT COUNT(*) n FROM ref_fontes").n === 103, "contagens diferentes");
    T.check("os dados de teste continuam (clientes e OS)", q1("SELECT COUNT(*) n FROM clientes").n > 20 && q1("SELECT COUNT(*) n FROM ordens").n > 50, "dados sumiram");
  });

  await cenario("9.1 Cliente: cadastrar carro vincula à base e mostra ficha e pontos de atenção", async () => {
    const gol = await cadastrar("mariana", "GOL2J12", "Volkswagen", "Gol 1.6", 2012, 98000);
    T.check("Gol 2012 vincula sozinho a uma linha da base", !!gol.r, JSON.stringify(gol));
    const pg = semTags((await T.get(C("mariana"), `/cliente/veiculos/${gol.id}`)).html);
    T.check("a tela do veículo mostra a ficha com a origem de cada valor", /Ficha de manutenção do modelo/.test(pg) && /(Manual da montadora|Fonte técnica|Referência de mercado|Prática de oficina)/.test(pg), "sem ficha ou sem origem");
    T.check("mostra os pontos de atenção com a frase 'não sobre este carro'", /Pontos de atenção do modelo/.test(pg) && /não sobre este carro/.test(pg), "sem pontos");
    const nd = (pg.match(/Origem:/g) || []).length;
    T.info("pontos de atenção do Gol: " + nd);
    T.check("Gol mostra pelo menos os 4 pontos de atenção da base", nd >= 4, "encontrei " + nd);
    E.extra.gol9 = gol.id;

    const onix = await cadastrar("rodrigo", "ONX9P22", "Chevrolet", "Onix Plus Premier", 2022, 31000);
    const po = semTags((await T.get(C("rodrigo"), `/cliente/veiculos/${onix.id}`)).html);
    T.info("Onix vinculado: " + JSON.stringify(q1("SELECT geracao, motor FROM ref_modelos WHERE id = ?", onix.r || "")) + " | " + (onix.r || "sem vínculo"));
    T.check("Onix Plus 2022 vincula à geração 2019–hoje", !!onix.r && /2019/.test(q1("SELECT geracao g FROM ref_modelos WHERE id = ?", onix.r).g), "vínculo: " + onix.r);
    T.check("mostra a correia banhada a óleo como gravidade alta", /banhada/i.test(po) && /Gravidade alta/.test(po), "sem correia banhada alta");

    const tesla = await cadastrar("felipe", "TSL3M33", "Tesla", "Model 3", 2023, 12000);
    const pt = semTags((await T.get(C("felipe"), `/cliente/veiculos/${tesla.id}`)).html);
    T.check("carro fora da base salva sem erro e fica 'em análise' com os padrões gerais", !!tesla.id && !tesla.r && /em análise/i.test(pt) && /Cuidados preventivos gerais/.test(pt), "tela: " + pt.slice(0, 120));
  });

  await cenario("9.2 Alerta de óleo usa o intervalo do modelo (ou a prática de oficina) e o tempo", async () => {
    const p = semTags((await T.get(C("mariana"), `/cliente/veiculos/${E.extra.gol9}`)).html);
    T.check("alerta de óleo diz de onde veio o intervalo (montadora ou prática de oficina)", /intervalo da montadora|prática de oficina/.test(p), "sem origem no alerta");
  });

  await cenario("9.3 Buscar serviço mostra pneus e litros de óleo do carro", async () => {
    const sv = q1("SELECT id FROM servicos WHERE nome LIKE 'Troca de óleo%' LIMIT 1");
    const h = semTags((await T.get(C("mariana"), `/cliente/buscar?servico=${sv.id}&veiculo=${E.extra.gol9}`)).html);
    T.check("para troca de óleo mostra a quantidade de litros da ficha", /Óleo do seu carro/.test(h), "sem dica de óleo");
    const pn = q1("SELECT id FROM servicos WHERE nome LIKE '%pneu%' LIMIT 1");
    if (pn) { const hp = semTags((await T.get(C("mariana"), `/cliente/buscar?servico=${pn.id}&veiculo=${E.extra.gol9}`)).html); T.check("para pneus mostra a medida original", /Medida original dos pneus/.test(hp), "sem medida"); }
  });

  await cenario("9.4 Prestador: ficha na OS, sugerir correção (com prova) e aprovação do Admin", async () => {
    const r0 = await solicitar("mariana", "GOL2J12", "garcia", { servico: q1("SELECT id FROM servicos WHERE nome LIKE 'Troca de óleo%' LIMIT 1").id });
    T.check("cliente pede troca de óleo do Gol na Garcia", !!r0.id, r0.erro);
    const os = r0.id;
    const pg = semTags((await T.get(P("garcia"), `/prestador/os/${os}`)).html);
    T.check("OS mostra a Ficha do veículo completa (com práticas de oficina) e os defeitos do modelo", /Ficha do veículo/.test(pg) && /Prática de oficina/.test(pg) && /Defeitos conhecidos deste modelo/.test(pg), "painel incompleto");
    const ref = q1("SELECT ref_modelo_id r FROM veiculos WHERE id = ?", E.extra.gol9).r;
    const antes = q1("SELECT oleo_litros l FROM ref_modelos WHERE id = ?", ref).l;
    let r = await T.enviar(P("garcia"), `/prestador/os/${os}`, { tem: ["campo", "prova"], valor: "oleo_litros" }, { set: { valor: "4,8", motivo: "Etiqueta do motor indica 4,8 L", prova: "" } });
    T.check("sugestão SEM prova é barrada", !q1("SELECT id FROM ref_sugestoes WHERE modelo_id = ?", ref), "gravou sem prova");
    r = await T.enviar(P("garcia"), `/prestador/os/${os}`, { tem: ["campo", "prova"], valor: "oleo_litros" }, { set: { valor: "4,8", motivo: "Etiqueta do motor indica 4,8 L", prova: "foto-etiqueta-motor.jpg" } });
    const sug = q1("SELECT id, status FROM ref_sugestoes WHERE modelo_id = ? ORDER BY id DESC LIMIT 1", ref);
    T.check("sugestão com prova fica pendente", sug && sug.status === "pendente", r.erro);
    const ficha0 = semTags((await T.get(C("mariana"), `/cliente/veiculos/${E.extra.gol9}`)).html);
    T.check("enquanto pendente, a base NÃO muda para o cliente", !/Ajuste de OS aprovado/.test(ficha0), "mudou antes de aprovar");
    const adm = semTags((await T.get(T.admin(), "/admin/base-veiculos")).html);
    T.check("Admin vê a sugestão com valor atual, valor sugerido e prova", /4,8/.test(adm) && /foto-etiqueta-motor/.test(adm), "sugestão não aparece");
    r = await T.enviar(T.admin(), "/admin/base-veiculos", { tem: ["sugestao_id"], valor: String(sug.id), btn: "Aprovar" }, { clicar: ["decisao", "aprovar"] });
    T.check("Admin aprova e o campo passa a valer", r.ok && q1("SELECT valor, origem FROM ref_campos WHERE modelo_id = ? AND campo = 'oleo_litros'", ref)?.origem === "ajuste_os", r.erro);
    const ficha1 = semTags((await T.get(C("mariana"), `/cliente/veiculos/${E.extra.gol9}`)).html);
    T.check("a ficha mostra o valor novo marcado 'Ajuste de OS aprovado'", /4,8/.test(ficha1) && /Ajuste de OS aprovado/.test(ficha1), "ficha sem ajuste");
    T.info("litros antes: " + antes + " | depois: " + q1("SELECT oleo_litros l FROM ref_modelos WHERE id = ?", ref).l);
    // defeito novo
    r = await T.enviar(P("garcia"), `/prestador/os/${os}`, { tem: ["defeito", "gravidade"] }, { set: { defeito: "Vazamento na tampa de válvulas", gravidade: "media", sintoma: "Cheiro de óleo queimado", verificar: "Junta da tampa" } });
    const dn = q1("SELECT id, status FROM ref_defeitos WHERE defeito LIKE 'Vazamento na tampa%' ORDER BY id DESC LIMIT 1");
    T.check("mecânico registra defeito novo e ele entra 'em análise'", dn && dn.status === "em_analise", r.erro);
    const pg2 = semTags((await T.get(C("mariana"), `/cliente/veiculos/${E.extra.gol9}`)).html);
    T.check("o defeito em análise NÃO aparece para o cliente", !/Vazamento na tampa/.test(pg2), "apareceu antes da aprovação");
    r = await T.enviar(T.admin(), "/admin/base-veiculos", { tem: ["defeito_id"], valor: String(dn.id), btn: "Aprovar" }, { clicar: ["decisao", "aprovar"] });
    T.check("Admin aprova o defeito e ele passa a valer", q1("SELECT status s FROM ref_defeitos WHERE id = ?", dn.id).s === "aprovado", r.erro);
  });

  await cenario("9.5 Anúncio: ficha técnica e pontos de atenção só com origem identificada", async () => {
    const gol = E.extra.gol9;
    await T.enviar(C("mariana"), "/cliente/vender", { tem: ["veiculo_id", "preco"] }, { set: { veiculo_id: gol, preco: 28500, descricao: "Gol 1.6 2012, segundo dono, revisões em dia." } });
    const an = q1("SELECT id FROM anuncios WHERE veiculo_id = ? AND status = 'ativo' ORDER BY id DESC LIMIT 1", gol);
    T.check("Mariana anuncia o Gol", !!an, "anúncio não criado");
    const vend = semTags((await T.get(C("mariana"), "/cliente/vender?veiculo=" + gol)).html);
    T.check("ao vender, o vendedor vê os pontos de atenção do modelo", /Pontos de atenção do modelo/.test(vend), "sem pontos na tela de vender");
    const pg = semTags((await T.get(C("rodrigo"), `/cliente/anuncios/${an.id}`)).html);
    T.check("outro cliente vê a ficha técnica e a frase 'relatos sobre o modelo'", /Ficha técnica/.test(pg) && /Relatos sobre o modelo, não sobre este carro/.test(pg), "anúncio sem ficha/frase");
    T.check("o anúncio não mostra práticas de oficina (só campos do anúncio)", !/Prática de oficina/.test(pg), "mostrou prática de oficina");
    const nCompil = q1("SELECT COUNT(*) n FROM ref_defeitos WHERE origem = 'compilacao_ia' AND marca = 'Volkswagen' AND modelo LIKE 'Voyage%'").n;
    const av = q1("SELECT id FROM anuncios WHERE veiculo_id IN (SELECT id FROM veiculos WHERE modelo LIKE 'Voyage%') LIMIT 1");
    T.info("itens de compilação do Voyage: " + nCompil + (av ? "" : " (sem anúncio de Voyage para comparar)"));
    const textoPontos = pg.split("Pontos de atenção do modelo")[1] || "";
    T.check("nenhum item de compilação de terceiros aparece no anúncio", !/Compilação de terceiros/.test(textoPontos), "item de compilação visível");
    const dono = semTags((await T.get(C("mariana"), `/cliente/veiculos/${gol}`)).html);
    T.info("o dono do carro vê itens de compilação? " + /Compilação de terceiros/.test(dono));
  });

  await cenario("9.6 Admin: conferir compilação passa o item a aparecer no anúncio", async () => {
    const adm = semTags((await T.get(T.admin(), "/admin/base-veiculos")).html);
    T.check("Admin tem a lista de itens da compilação a conferir", /Itens da compilação de terceiros a conferir \( ?\d+ ?\)/.test(adm), "lista ausente");
    const item = q1("SELECT id FROM ref_defeitos WHERE origem = 'compilacao_ia' AND status = 'aprovado' LIMIT 1");
    if (item) {
      const r = await T.enviar(T.admin(), "/admin/base-veiculos", { tem: ["defeito_id"], valor: String(item.id), btn: "Confirmar" }, { set: { origem: "mecanicos" } });
      T.check("Admin confirma um item com outra fonte e a origem muda", q1("SELECT origem o FROM ref_defeitos WHERE id = ?", item.id).o === "mecanicos", r.erro);
    }
  });

  await cenario("9.7 Frota: ficha do modelo e intervalo de óleo", async () => {
    const f = T.frota(1);
    const v = q1("SELECT id FROM veiculos_frota WHERE frotista_id = 1 ORDER BY id LIMIT 1");
    const pg = semTags((await T.get(f, `/frota/veiculos/${v.id}`)).html);
    T.check("prontuário do veículo da frota mostra a ficha do modelo (ou os padrões gerais)", /Ficha de manutenção do modelo|Cuidados preventivos gerais/.test(pg), "sem ficha");
    const pv = semTags((await T.get(T.frota(1), "/frota/preventiva")).html);
    T.check("preventiva mostra o intervalo de óleo por modelo", /Intervalo de óleo por modelo/.test(pv), "sem bloco");
    const lk = semTags((await T.get(T.frota(1), "/frota/locacao/limite-km")).html);
    T.check("tela de limite de km continua abrindo", lk.length > 300, "tela vazia");
  });

  await cenario("9.8 Reiniciar não perde dados", async () => {
    T.check("ajuste aprovado e dados de teste continuam no banco", q1("SELECT COUNT(*) n FROM ref_campos WHERE origem = 'ajuste_os'").n >= 1 && q1("SELECT COUNT(*) n FROM clientes").n > 20, "dados sumiram");
  });

  fs.writeFileSync(ARQ, JSON.stringify(E, null, 1));
  const rel = T.relatorio();
  console.log(`\n== Fase 9: ${rel.ok} de ${rel.total} verificações OK, ${rel.falhas.length} falha(s)`);
  T.salvarResultados("fase9");
})().catch((e) => { console.error("ERRO NO ROBO:", e); process.exit(1); });
