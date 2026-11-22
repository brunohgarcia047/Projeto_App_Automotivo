// Ferramentas comuns dos testes: navegar, preencher e enviar formulários do app de verdade.
export const texto = (h) => h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").replace(/\(\s+([^()]*?)\s+\)/g, "($1)");
const attr = (tag, n) => { const m = new RegExp(`${n}="([^"]*)"`).exec(tag); return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"') : null; };

export function criarTeste(BASE) {
  let falhas = 0, total = 0;
  const ok = (nome, cond, extra = "") => { total++; if (!cond) { falhas++; console.log("FALHA:", nome, extra); } };
  const resumo = () => { console.log(`\n${total - falhas}/${total} verificações OK`); process.exit(falhas ? 1 : 0); };

  async function pegar(p, ck = "") {
    const r = await fetch(BASE + p, { headers: { cookie: ck }, redirect: "manual" });
    return { status: r.status, html: await r.text(), loc: r.headers.get("location") };
  }

  // Envia o formulário da página que contém o campo `marca`. `valores` troca ou apaga (null) campos.
  // indice -1 = o último formulário que combina; contem = texto que o formulário precisa ter (ex.: o nome do botão).
  async function enviar(pagina, marca, valores = {}, { ck = "", indice = 0, contem = null, headers = {} } = {}) {
    const { html } = await pegar(pagina, ck);
    const achados = [...html.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).filter((f) => f.includes(`name="${marca}"`) && ([].concat(contem ?? []).every((c) => f.includes(c))));
    const form = achados.at(indice);
    if (!form) throw new Error(`Formulário com "${marca}" não encontrado em ${pagina}`);
    const fd = new FormData();
    for (const tag of form.match(/<input[^>]*>/g) ?? []) {
      const nome = attr(tag, "name");
      if (!nome) continue;
      if (nome.startsWith("$ACTION")) { fd.set(nome, attr(tag, "value") ?? ""); continue; }
      const tipo = attr(tag, "type");
      if (tipo === "checkbox") { if (/checked/.test(tag)) fd.set(nome, "on"); continue; }
      if (tipo === "file") continue;
      fd.set(nome, attr(tag, "value") ?? "");
    }
    for (const sel of form.match(/<select[\s\S]*?<\/select>/g) ?? []) {
      const nome = attr(sel.match(/<select[^>]*>/)[0], "name");
      const marcado = /<option[^>]*selected[^>]*value="([^"]*)"/.exec(sel) ?? /<option[^>]*value="([^"]*)"[^>]*selected/.exec(sel);
      if (nome && marcado) fd.set(nome, marcado[1]);
    }
    for (const ta of form.match(/<textarea[\s\S]*?<\/textarea>/g) ?? []) {
      const nome = attr(ta.match(/<textarea[^>]*>/)[0], "name");
      if (nome) fd.set(nome, "");
    }
    for (const [k, v] of Object.entries(valores)) { if (v === null) fd.delete(k); else fd.set(k, v); }
    const r = await fetch(BASE + pagina, { method: "POST", body: fd, headers: { cookie: ck, ...headers }, redirect: "manual" });
    const loc = r.headers.get("location") ?? "";
    const corpo = r.status === 200 ? texto(await r.text()) : "";
    const q = new URLSearchParams(loc.split("?")[1]?.split("#")[0] ?? "");
    const setCookie = (r.headers.getSetCookie?.() ?? []);
    return { status: r.status, loc, corpo, ok: q.get("ok"), erro: q.get("erro"), setCookie: setCookie.join(";"), cookie: setCookie.map((c) => c.split(";")[0]).join("; ") };
  }

  async function entrarTeste(id) {
    const r = await fetch(`${BASE}/api/entrar-teste?id=${id}`, { redirect: "manual" });
    return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  }

  return { ok, resumo, pegar, enviar, entrarTeste, BASE };
}

// Foto PNG mínima válida (1x1) para os testes de envio.
export const PNG = () => new File([Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0))], "foto.png", { type: "image/png" });
