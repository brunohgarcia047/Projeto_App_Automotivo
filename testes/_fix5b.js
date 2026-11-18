const fs=require("fs");
let s=fs.readFileSync("testes/05-operacao.js","utf8");
function between(a,b,novo){const i=s.indexOf(a);const j=s.indexOf(b,i);if(i<0||j<0)throw new Error("marcador "+a.slice(0,50));s=s.slice(0,i)+novo+s.slice(j);}
// 5.1 filtro
between('    const celulas = (h, t)','    // inventário',`    const rawF = (await T.get(P("garcia"), "/prestador/estoque?q=amortecedor")).html;
    const linhasF = rawF.split("<tr").length - 2; // sem o cabeçalho
    T.check("busca no estoque filtra por nome (amortecedor): a tabela fica só com as linhas de amortecedor", linhasF >= 1 && linhasF <= 2 && /Amortecedor dianteiro/.test(rawF), "linhas na tabela: " + linhasF);
`);
// 5.2 devolver pedido pendente
between('    r = await T.enviar(P("garcia"), urlC, { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 2 } });\n    const p2','    r = await T.enviar(P("garcia"), urlC, { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 0 } });',`    r = await T.enviar(P("garcia"), urlC, { tem: ["peca_id"], valor: String(peca.id), btn: "Pedir" }, { set: { quantidade: 2 } });
    const p2 = ultimo("SELECT id FROM pedidos_compra WHERE prestador_id = ? ORDER BY id DESC LIMIT 1", E.prestadores.garcia);
    r = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["pedido_id"], valor: String(p2.id), btn: "Devolver" }, { clicar: ["acao", "devolver"] });
    T.check("prestador devolve um pedido que não chegou como combinado", r.ok && ultimo("SELECT status FROM pedidos_compra WHERE id = ?", p2.id).status === "devolvido", r.erro || "status " + ultimo("SELECT status FROM pedidos_compra WHERE id = ?", p2.id).status);
    const jaRec = await T.enviar(P("garcia"), "/prestador/compras", { tem: ["pedido_id"], valor: String(ped.id) }, { clicar: ["acao", "devolver"] });
    T.check("pedido já recebido não oferece devolução (sem botão)", !jaRec.ok, "formulario de devolucao ainda existe para pedido recebido");
`);
// 5.8 busca
between('    for (const [q, esperado] of termos) {','    const vazio = semTags',`    for (const [q, esperado] of termos) {
      const h = semTags((await T.get(C("mariana"), \`/cliente/buscar?q=\${encodeURIComponent(q)}&veiculo=\${veic}\`)).html);
      const sugestoes = h.split("Entendi que você pode precisar de:")[1] || "";
      const direto = /estimativa de/.test(h); // o app foi direto para a lista de prestadores do serviço
      const achou = !/Nada encontrado/.test(h) && (sugestoes.toLowerCase().includes(esperado.toLowerCase()) || direto);
      T.check(\`busca "\${q}" leva ao serviço certo (\${esperado})\`, achou, /Nada encontrado/.test(h) ? "'Nada encontrado' para esta palavra (a categoria existe, mas a palavra não está nas palavras-chave)" : "serviço não sugerido");
    }
    const sv = await T.get(C("mariana"), \`/cliente/buscar?servico=1&veiculo=\${veic}\`);
    const tsv = semTags(sv.html);
    T.check("escolher um serviço lista as oficinas novas (Garcia, Rota Sul, Bavária) com preço estimado", /Garcia/.test(tsv) && /Rota Sul/.test(tsv) && /Bav/.test(tsv) && /estimativa de/.test(tsv), "lista incompleta");
    const cidadeOk = ultimo("SELECT lat, lng FROM prestadores WHERE id = ?", E.prestadores.garcia);
    T.check("prestador de Blumenau tem coordenadas de Blumenau (e não as de Florianópolis)", Math.abs(cidadeOk.lat - -26.9194) < 0.2, \`coordenadas gravadas: \${cidadeOk.lat}, \${cidadeOk.lng} (as de Florianópolis); o app só conhece Florianópolis, São José, Palhoça e Biguaçu e usa Florianópolis para qualquer outra cidade\`);
`);
fs.writeFileSync("testes/05-operacao.js",s);console.log("ok");
