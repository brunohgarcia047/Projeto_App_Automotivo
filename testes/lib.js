// Robô de teste do AutoApp: usa o app pelos mesmos formulários que uma pessoa usaria (servidor em http://localhost:3000)
// e confere o banco depois de cada passo. Cada verificação entra no relatório (testes/RELATORIO.md).
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const BASE = process.env.APP_URL || "http://localhost:3000";
const RAIZ = path.resolve(__dirname, "..");
const BANCO = path.join(RAIZ, "app", "data", "app.db");

const resultados = []; // { secao, nome, ok, detalhe }
let secaoAtual = "Geral";
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

function db() { return new DatabaseSync(BANCO); }
function q(sql, ...p) { const d = db(); try { return d.prepare(sql).all(...p); } finally { d.close(); } }
function q1(sql, ...p) { return q(sql, ...p)[0]; }

function secao(t) { secaoAtual = t; console.log("\n## " + t); }
function check(nome, cond, detalhe = "") {
  const ok = !!cond;
  resultados.push({ secao: secaoAtual, nome, ok, detalhe: ok ? "" : String(detalhe) });
  console.log((ok ? "  OK   " : "  FALHA") + " " + nome + (ok || !detalhe ? "" : "  -> " + detalhe));
  return ok;
}
function info(t) { console.log("  .. " + t); }

// ---------- sessão ----------
const cookie = (s) => (s ? "sessao=" + encodeURIComponent(JSON.stringify(s)) : "");
const cliente = (id) => ({ perfil: "cliente", id });
const prestador = (id, funcionario) => (funcionario ? { perfil: "prestador", id, funcionario } : { perfil: "prestador", id });
const frota = (id) => ({ perfil: "frota", id });
const admin = () => ({ perfil: "admin", id: 0 });

// ---------- HTTP ----------
async function get(sess, caminho) {
  const r = await fetch(BASE + caminho, { headers: { cookie: cookie(sess) }, redirect: "manual" });
  const html = await r.text();
  return { status: r.status, html, location: r.headers.get("location") || "" };
}

function decodificar(t) {
  return t.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

// Extrai os formulários do HTML: ação, campos e botões.
function formularios(html) {
  return html.split("<form").slice(1).map((bruto) => {
    const corpo = bruto.split("</form>")[0];
    const aid = (corpo.match(/name="(\$ACTION_ID_[0-9a-f]+)"/) || [])[1];
    const campos = [];
    for (const m of corpo.matchAll(/<input([^>]*)>/g)) {
      const a = m[1];
      const nome = (a.match(/name="([^"]+)"/) || [])[1];
      if (!nome || nome.startsWith("$ACTION")) continue;
      campos.push({ nome, tipo: (a.match(/type="([^"]+)"/) || [])[1] || "text", valor: decodificar((a.match(/value="([^"]*)"/) || [])[1] ?? ""), marcado: /checked/.test(a) });
    }
    for (const m of corpo.matchAll(/<select([^>]*)>([\s\S]*?)<\/select>/g)) {
      const nome = (m[1].match(/name="([^"]+)"/) || [])[1];
      if (!nome) continue;
      const opts = [...m[2].matchAll(/<option([^>]*)>([\s\S]*?)<\/option>/g)].map((o) => ({ valor: decodificar((o[1].match(/value="([^"]*)"/) || [])[1] ?? ""), sel: /selected/.test(o[1]), texto: decodificar(o[2].replace(/<[^>]+>/g, "")) }));
      campos.push({ nome, tipo: "select", opts, valor: (opts.find((o) => o.sel) || opts[0] || { valor: "" }).valor });
    }
    for (const m of corpo.matchAll(/<textarea([^>]*)>([\s\S]*?)<\/textarea>/g)) {
      const nome = (m[1].match(/name="([^"]+)"/) || [])[1];
      if (nome) campos.push({ nome, tipo: "textarea", valor: decodificar(m[2]) });
    }
    const botoes = [...corpo.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map((b) => ({
      nome: (b[1].match(/name="([^"]+)"/) || [])[1], valor: decodificar((b[1].match(/value="([^"]*)"/) || [])[1] ?? ""), texto: decodificar(b[2].replace(/<[^>]+>/g, "").trim()),
    }));
    return { aid, campos, botoes, corpo };
  });
}

// Escolhe o formulário: por texto do botão (btn), por campo presente (tem) ou por trecho do corpo (contem).
function escolher(forms, alvo) {
  const lista = forms.filter((f) => f.aid);
  const achados = lista.filter((f) =>
    (!alvo.tem || [].concat(alvo.tem).every((n) => f.campos.some((c) => c.nome === n))) &&
    (!alvo.btn || f.botoes.some((b) => b.texto.includes(alvo.btn))) &&
    (!alvo.contem || f.corpo.includes(alvo.contem)) &&
    (!alvo.valor || f.campos.some((c) => c.valor === String(alvo.valor)))
  );
  return achados[alvo.indice || 0];
}

// Envia um formulário. alvo: { tem, btn, contem, valor, indice }. Opções: set (campos), desmarcar (checkboxes), clicar ([nome,valor] de botão), marcar (checkboxes extras)
async function enviar(sess, caminho, alvo, opc = {}) {
  const pag = await get(sess, caminho);
  if (pag.status >= 300 && pag.status < 400) return { ok: false, status: pag.status, location: pag.location, erro: "pagina redirecionou: " + pag.location };
  const form = escolher(formularios(pag.html), alvo);
  if (!form) return { ok: false, status: pag.status, erro: "formulario nao encontrado: " + JSON.stringify(alvo) };
  const fd = new FormData();
  fd.append(form.aid, "");
  const set = opc.set || {};
  const desmarcar = new Set(opc.desmarcar || []);
  const marcar = new Set(opc.marcar || []);
  const jaIncluidos = new Set();
  for (const c of form.campos) {
    if (c.tipo === "checkbox") { if ((c.marcado && !desmarcar.has(c.nome)) || marcar.has(c.nome)) fd.append(c.nome, "on"); continue; }
    if (c.tipo === "radio") { if (c.nome in set) { if (String(set[c.nome]) === c.valor) fd.append(c.nome, c.valor); } else if (c.marcado) fd.append(c.nome, c.valor); continue; }
    if (c.tipo === "submit" || c.tipo === "button") continue;
    if (c.nome in set) { if (!jaIncluidos.has(c.nome)) { fd.append(c.nome, String(set[c.nome])); jaIncluidos.add(c.nome); } }
    else fd.append(c.nome, c.valor);
  }
  for (const [k, v] of Object.entries(set)) if (!form.campos.some((c) => c.nome === k) && !jaIncluidos.has(k)) fd.append(k, String(v));
  if (opc.clicar) fd.append(opc.clicar[0], String(opc.clicar[1]));
  const r = await fetch(BASE + caminho, { method: "POST", body: fd, headers: { cookie: cookie(sess) }, redirect: "manual" });
  const location = r.headers.get("location") || "";
  const setCookie = r.headers.get("set-cookie") || "";
  let corpo = "";
  try { corpo = await r.text(); } catch { /* sem corpo */ }
  const erroUrl = (location.match(/[?&]erro[a-z_]*=([^&]*)/) || [])[1];
  return {
    ok: r.status < 400 && !erroUrl, status: r.status, location, setCookie,
    erro: erroUrl ? decodeURIComponent(erroUrl.replace(/\+/g, " ")) : r.status >= 400 ? "HTTP " + r.status : "",
  };
}

// Descobre valores de uma lista de escolha pelo texto (ex.: escolher o veículo pela placa).
async function opcao(sess, caminho, alvo, campo, trecho) {
  const pag = await get(sess, caminho);
  const form = escolher(formularios(pag.html), alvo);
  const c = form && form.campos.find((x) => x.nome === campo);
  const o = c && c.opts && c.opts.find((x) => x.texto.toLowerCase().includes(String(trecho).toLowerCase()));
  return o ? o.valor : undefined;
}

function relatorio() {
  const total = resultados.length, falhas = resultados.filter((r) => !r.ok);
  return { total, ok: total - falhas.length, falhas, resultados };
}
// Guarda os resultados em testes/resultados.json. Cada seção rodada substitui a versão anterior da mesma seção.
function salvarResultados(fase) {
  const arq = path.join(__dirname, "resultados.json");
  const antigo = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, "utf8")) : [];
  const secoes = new Set(resultados.map((r) => r.secao));
  const mantidos = antigo.filter((r) => !secoes.has(r.secao));
  fs.writeFileSync(arq, JSON.stringify([...mantidos, ...resultados.map((r) => ({ ...r, fase }))], null, 1));
}

module.exports = { BASE, RAIZ, db, q, q1, secao, check, info, get, enviar, formularios, escolher, opcao, cliente, prestador, frota, admin, pausa, relatorio, salvarResultados, resultados };
