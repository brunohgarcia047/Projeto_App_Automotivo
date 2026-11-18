// Reteste dos pontos que falharam por erro do robô na 07 (comprovante, contestação, ativar/desativar frotista).
const T = require("./lib"); const D = require("./dados");
const q1 = T.q1, F = (id) => T.frota(id);
(async () => {
  T.secao("7.R Reteste");
  console.log(T.q("SELECT p.id,p.status,p.contrato_id,c.status cs,c.cliente_id FROM pagamentos_semanais p JOIN contratos c ON c.id=p.contrato_id ORDER BY p.id").map(x=>JSON.stringify(x)).join("\n"));
  // contestação
  const c = q1("SELECT id FROM contestacoes WHERE status='aberta' ORDER BY id LIMIT 1");
  let r = await T.enviar(F(1), "/frota", { tem: ["contestacao_id"], btn: "Aceitar contestação" }, { set: { decisao: "Foto de retirada comprova que o risco já existia." } });
  T.check("locadora decide a contestação no painel (aceita, com texto da decisão)", r.ok && q1("SELECT status FROM contestacoes WHERE id=?", c.id).status !== "aberta", r.erro);
  // frotista desativado
  const fid = q1("SELECT id, documento d, ativo FROM frotistas WHERE nome LIKE 'Itaja%' ORDER BY id LIMIT 1");
  T.info("Itajaí Log ativo=" + fid.ativo);
  const botoes = async () => T.formularios((await T.get(T.admin(), "/admin/frotistas")).html).find(x => x.campos.some(k => k.nome==="frotista_id" && k.valor===String(fid.id)) && x.botoes.some(b => /ativ|suspend/i.test(b.texto)));
  let f = await botoes(); T.info("botão: " + f.botoes.map(b=>b.texto));
  r = await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(fid.id), btn: f.botoes.find(b=>/ativ|suspend/i.test(b.texto)).texto }, {});
  const off = q1("SELECT ativo a FROM frotistas WHERE id=?", fid.id).a;
  const lg = await T.enviar(null, "/", { btn: "Entrar como Frotista" }, { set: { cnpj: fid.d, papel: "admin", nome: "Sérgio Admin", senha: D.SENHA } });
  T.check("admin desativa o frotista", off !== fid.ativo, "estado não mudou");
  T.check("frotista desativado não consegue entrar", off === 0 ? !lg.ok : true, `ativo=${off}; login: ${lg.erro||lg.location}`);
  f = await botoes();
  r = await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(fid.id), btn: f.botoes.find(b=>/ativ|suspend/i.test(b.texto)).texto }, {});
  T.check("admin reativa o frotista (volta ao estado original)", q1("SELECT ativo a FROM frotistas WHERE id=?", fid.id).a === fid.ativo, "não voltou");
  console.log(JSON.stringify(T.relatorio().falhas));
  T.salvarResultados("fase6b-reteste");
})();
