// Troca um texto do site por outro, sem precisar do Claude. Uso: duplo clique em trocar-texto.bat
// 1) procura o texto nas telas e mostra onde ele aparece; 2) pede confirmação; 3) guarda cópia de segurança e troca.
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const RAIZ = path.join(__dirname, "app", "src");
const EXT = new Set([".tsx", ".ts"]);
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const perguntar = (t) => new Promise((r) => rl.question(t, (x) => r(x.trim())));

function arquivos(dir, lista = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) arquivos(p, lista);
    else if (EXT.has(path.extname(e.name))) lista.push(p);
  }
  return lista;
}

(async () => {
  console.log("\n=== Trocar um texto do site ===");
  console.log("Dica: copie o texto exatamente como aparece na tela (maiúsculas, acentos e pontuação).\n");
  const antigo = await perguntar("Texto que aparece hoje (o que quer mudar): ");
  if (antigo.length < 3) { console.log("Texto curto demais. Nada foi feito."); rl.close(); return; }
  const achados = arquivos(RAIZ).map((f) => {
    const t = fs.readFileSync(f, "utf8");
    const n = t.split(antigo).length - 1;
    return n ? { f, n } : null;
  }).filter(Boolean);
  if (!achados.length) {
    console.log("\nNão encontrei esse texto. Confira se copiou igual ao da tela.");
    console.log("(Textos que mudam com dados, como nomes e valores, não ficam no código.)");
    rl.close(); return;
  }
  console.log(`\nEncontrei ${achados.reduce((s, a) => s + a.n, 0)} lugar(es):`);
  achados.forEach((a) => console.log(`  ${a.n}x  ${path.relative(__dirname, a.f)}`));
  const novo = await perguntar("\nTexto novo (deixe vazio para só consultar): ");
  if (!novo) { console.log("Nada foi alterado."); rl.close(); return; }
  if ((await perguntar(`Trocar por "${novo}"? (s/n): `)).toLowerCase() !== "s") { console.log("Cancelado. Nada foi alterado."); rl.close(); return; }

  const pasta = path.join(__dirname, "backups", "textos-" + new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19));
  for (const a of achados) {
    const rel = path.relative(__dirname, a.f);
    fs.mkdirSync(path.dirname(path.join(pasta, rel)), { recursive: true });
    fs.copyFileSync(a.f, path.join(pasta, rel));
    fs.writeFileSync(a.f, fs.readFileSync(a.f, "utf8").split(antigo).join(novo));
  }
  console.log(`\nPronto! Troquei em ${achados.length} arquivo(s). Cópia de segurança em: ${path.relative(__dirname, pasta)}`);
  console.log("Atualize a página no navegador (F5). Se o app estiver desligado, ligue com iniciar.bat.");
  console.log("Para desfazer: copie os arquivos da pasta de segurança de volta para o mesmo caminho.");
  rl.close();
})();
