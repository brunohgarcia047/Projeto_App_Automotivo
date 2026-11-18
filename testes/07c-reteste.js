const T = require("./lib"); const q1 = T.q1; const F = (id) => T.frota(id);
(async () => {
  T.secao("7.R2 Reteste pagamento semanal e frotista");
  const fid = q1("SELECT id FROM frotistas WHERE nome LIKE 'Itaja%' ORDER BY id LIMIT 1").id;
  if (q1("SELECT ativo a FROM frotistas WHERE id=?", fid).a === 0) {
    const f = T.formularios((await T.get(T.admin(), "/admin/frotistas")).html).find(x => x.campos.some(k => k.nome==="frotista_id" && k.valor===String(fid)) && x.botoes.some(b => /ativ/i.test(b.texto)));
    await T.enviar(T.admin(), "/admin/frotistas", { tem: ["frotista_id"], valor: String(fid), btn: f.botoes.find(b=>/ativ/i.test(b.texto)).texto }, {});
  }
  T.check("Itajaí Log está ativo de novo", q1("SELECT ativo a FROM frotistas WHERE id=?", fid).a === 1, "continua inativo");
  const pid = 6, cli = 5;
  let r = await T.enviar(T.cliente(cli), "/cliente/locacao", { tem: ["pagamento_id", "comprovante"], valor: String(pid) }, { set: { comprovante: "pix-semana.png" } });
  T.check("motorista anexa o comprovante do Pix", r.ok && q1("SELECT status s FROM pagamentos_semanais WHERE id=?", pid).s === "amarelo", r.erro);
  r = await T.enviar(F(1), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pid), btn: "✗" }, { set: { motivo: "" } });
  T.check("recusar comprovante SEM motivo é barrado", q1("SELECT status s FROM pagamentos_semanais WHERE id=?", pid).s === "amarelo", "recusou sem motivo");
  r = await T.enviar(F(1), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pid), btn: "✗" }, { set: { motivo: "Valor do Pix menor que o contrato." } });
  T.check("locadora recusa com motivo (volta para vermelho)", q1("SELECT status s FROM pagamentos_semanais WHERE id=?", pid).s === "vermelho", r.erro);
  await T.enviar(T.cliente(cli), "/cliente/locacao", { tem: ["pagamento_id", "comprovante"], valor: String(pid) }, { set: { comprovante: "pix-corrigido.png" } });
  r = await T.enviar(F(1), "/frota/locacao/pagamentos", { tem: ["pagamento_id"], valor: String(pid), btn: "✓" }, { clicar: ["decisao", "aprovar"] });
  T.check("locadora aprova o novo comprovante (verde)", q1("SELECT status s FROM pagamentos_semanais WHERE id=?", pid).s === "verde", r.erro);
  console.log(JSON.stringify(T.relatorio().falhas));
  T.salvarResultados("fase6b-reteste2");
})();
