// node testes/explorar.js <perfil:cliente|prestador|frota|admin|anon> <id> <caminho> ...   -> lista os formulários de cada página
const T = require("./lib");
(async () => {
  const [, , perfil, id, ...caminhos] = process.argv;
  const sess = perfil === "anon" ? null : { perfil, id: Number(id) };
  for (const c of caminhos) {
    const r = await T.get(sess, c);
    console.log("\n=== " + c + " [" + r.status + "] " + (r.location || ""));
    T.formularios(r.html).forEach((f, i) => {
      const campos = f.campos.filter((x) => x.tipo !== "hidden" || true).map((x) => x.nome + (x.tipo === "select" ? "{" + x.opts.slice(0, 4).map((o) => o.valor).join("|") + (x.opts.length > 4 ? "…" : "") + "}" : x.tipo === "hidden" ? "=" + x.valor : x.tipo === "checkbox" ? "[x]" : ""));
      console.log("  form " + i + (f.aid ? "" : " (sem acao)") + ": " + campos.join(", ") + "  | botoes: " + f.botoes.map((b) => b.texto + (b.nome ? "(" + b.nome + "=" + b.valor + ")" : "")).join(" / "));
    });
  }
})();
