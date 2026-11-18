const T = require("./lib");
console.log("SERVICOS POR CATEGORIA");
for (const r of T.q("SELECT categoria, COUNT(*) n FROM servicos GROUP BY categoria")) console.log(" ", r.categoria, r.n);
for (const r of T.q("SELECT id, categoria, nome, tempo_padrao_h h, preco_fixo pf, nivel FROM servicos ORDER BY categoria, id")) console.log(`  #${r.id} ${r.categoria} | ${r.nome} | ${r.h}h | fixo=${r.pf} | ${r.nivel}`);
console.log("FAMILIAS DO CATALOGO DE PECAS");
for (const r of T.q("SELECT familia, GROUP_CONCAT(DISTINCT linha) l, COUNT(*) n FROM pecas GROUP BY familia")) console.log(" ", r.familia, "|", r.l, "|", r.n);
console.log("PRESTADORES:", T.q("SELECT COUNT(*) n FROM prestadores")[0].n, " CLIENTES:", T.q("SELECT COUNT(*) n FROM clientes")[0].n);
