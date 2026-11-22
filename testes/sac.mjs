// Balão SAC do AutoApp: clientes, prestadores e frotistas escrevem; o administrador responde.
// Uso: node testes/sac.mjs [url-base]   (padrão http://localhost:3000)
import { criarTeste, texto } from "./_util.mjs";
const BASE = process.argv[2] ?? "http://localhost:3000";
const { ok, resumo, pegar, enviar } = criarTeste(BASE);

// entra num perfil de teste pelo botão "Entrar" da tela de perfis de teste
async function entrarComo(perfil, extra = []) {
  const r = await enviar("/perfis-teste", "perfil", {}, { contem: [`value="${perfil}"`, ...extra] });
  return r.cookie;
}
const cliente = await entrarComo("cliente");
const prestador = await entrarComo("prestador", ["Entrar (dono)"]);
const admin = "sessao=" + encodeURIComponent(JSON.stringify({ perfil: "admin", id: 0 }));
const ip = () => ({ "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 200) + 20}` });
const sac = (ck, valores, headers = ip()) => enviar("/perfis-teste", "mensagem", valores, { ck, headers });
const caixa = async () => texto((await pegar("/admin/mensagens", admin)).html);
// acha o número da mensagem pelo texto dela na caixa de entrada
async function idPorTexto(txt) {
  const { html } = await pegar("/admin/mensagens", admin);
  const pos = html.indexOf(txt);
  return /name="id" value="(\d+)"/.exec(html.slice(pos))?.[1];
}

ok("login de teste como cliente, prestador e administrador funcionam", !!cliente && !!prestador && (await pegar("/admin/mensagens", admin)).status === 200, `${cliente} | ${prestador}`);

// ---- O balão aparece nas telas, menos na área do administrador
for (const [rotulo, caminho, ck] of [["entrada", "/", ""], ["perfis de teste", "/perfis-teste", ""], ["cliente", "/cliente", cliente], ["prestador", "/prestador", prestador]]) {
  const h = (await pegar(caminho, ck)).html;
  ok(`balão SAC aparece (${rotulo})`, h.includes("Abrir o SAC") && h.includes("Fale com a gente"));
}
ok("o balão não aparece dentro da área do administrador", !(await pegar("/admin/mensagens", admin)).html.includes("Abrir o SAC"));
ok("visitante informa nome e contato; logado não precisa", /name="contato"/.test((await pegar("/")).html) && !/name="contato"/.test((await pegar("/cliente", cliente)).html));

// ---- Validações
let r = await sac("", { nome: "", contato: "47 99999-0000", mensagem: "Olá, tenho uma dúvida sobre o app" });
ok("visitante sem nome é recusado", r.corpo.includes("Informe seu nome"), r.corpo.slice(0, 160));
r = await sac("", { nome: "Visitante", contato: "", mensagem: "Olá, tenho uma dúvida sobre o app" });
ok("visitante sem contato é recusado", r.corpo.includes("WhatsApp ou e-mail"));
r = await sac("", { nome: "Visitante", contato: "47 99999-0000", mensagem: "oi" });
ok("mensagem curta demais é recusada", r.corpo.includes("pelo menos 5 letras"));

// ---- Visitante, cliente e prestador enviam
const unica = `Dúvida do visitante ${Date.now()}`;
r = await sac("", { nome: "Visitante Teste", contato: "47 99999-0000", categoria: "duvida", mensagem: unica });
ok("visitante envia uma mensagem", r.corpo.includes("Recebemos a sua mensagem"), r.corpo.slice(0, 200));
r = await sac("", { nome: "Visitante Teste", contato: "47 99999-0000", mensagem: unica }, { "x-forwarded-for": "198.51.100.77" });
ok("a mesma mensagem enviada de novo é recusada", r.corpo.includes("já enviou essa mensagem"));
const doCliente = `Meu orçamento não chegou ${Date.now()}`;
r = await sac(cliente, { categoria: "problema", mensagem: doCliente });
ok("cliente logado envia sem informar nome nem contato", r.corpo.includes("Recebemos a sua mensagem"), r.corpo.slice(0, 200));
const doPrestador = `Quando cai o repasse? ${Date.now()}`;
r = await sac(prestador, { categoria: "pagamento", mensagem: doPrestador });
ok("prestador logado envia (assunto pagamento ou repasse)", r.corpo.includes("Recebemos a sua mensagem"), r.corpo.slice(0, 200));
const pCliente = texto((await pegar("/cliente", cliente)).html);
ok("o cliente vê a própria mensagem aguardando resposta", pCliente.includes(doCliente) && pCliente.includes("Aguardando resposta"));
ok("o cliente NÃO vê a mensagem do prestador", !pCliente.includes(doPrestador));
ok("o prestador NÃO vê a mensagem do cliente", !texto((await pegar("/prestador", prestador)).html).includes(doCliente));
ok("visitante NÃO vê mensagens de ninguém", !texto((await pegar("/")).html).includes(doCliente));

// ---- Limite de mensagens seguidas e campo-armadilha
let ultimo;
for (let i = 0; i < 6; i++) ultimo = await sac("", { nome: "Spammer", contato: "47 98888-7777", mensagem: `Mensagem em sequência número ${i} ${Date.now()}` }, { "x-forwarded-for": "198.51.100.99" });
ok("limite de mensagens seguidas", ultimo.corpo.includes("muitas mensagens"));
await sac("", { nome: "Robô", contato: "robo@spam.com", mensagem: "Compre agora!!! promoção", site: "http://spam.com" });
ok("robô que preenche o campo-armadilha não deixa mensagem", !(await caixa()).includes("Compre agora!!!"));

// ---- Administrador
ok("SEGURANÇA: cliente não abre a caixa de entrada (volta para a entrada)", (await pegar("/admin/mensagens", cliente)).status >= 300);
ok("SEGURANÇA: prestador não abre a caixa de entrada", (await pegar("/admin/mensagens", prestador)).status >= 300);
ok("SEGURANÇA: visitante não abre a caixa de entrada", (await pegar("/admin/mensagens")).status >= 300);
let c = await caixa();
ok("admin vê a mensagem do visitante com contato e link do WhatsApp", c.includes(unica) && c.includes("47 99999-0000") && (await pegar("/admin/mensagens", admin)).html.includes("https://wa.me/5547999990000"));
ok("admin vê quem mandou: cliente e prestador, com a categoria", c.includes(doCliente) && c.includes("Cliente") && c.includes("Problema no app") && c.includes(doPrestador) && c.includes("Prestador") && c.includes("Pagamento ou repasse"));
ok("o menu do administrador mostra quantas mensagens estão novas", /Mensagens \(\d+\)/.test(c));
const xss = "<script>alert('xss')</script> teste";
await sac("", { nome: "Atacante", contato: "47 97777-6666", mensagem: xss });
const bruto = (await pegar("/admin/mensagens", admin)).html;
ok("SEGURANÇA: texto com <script> aparece escapado", !bruto.includes("<script>alert('xss')") && /&lt;script&gt;alert/.test(bruto));

// ---- Responder, o cliente ver a resposta, resolver e apagar
const idCli = await idPorTexto(doCliente);
r = await enviar("/admin/mensagens", "resposta", { resposta: "" }, { ck: admin, contem: `name="id" value="${idCli}"` });
ok("admin: resposta vazia é recusada", !!r.erro, JSON.stringify(r));
r = await enviar("/admin/mensagens", "resposta", { resposta: "Já reenviamos o seu orçamento. Obrigado!" }, { ck: admin, contem: `name="id" value="${idCli}"` });
ok("admin responde ao cliente", r.ok?.includes("Resposta"), JSON.stringify(r));
const cp = texto((await pegar("/cliente", cliente)).html);
ok("o cliente vê a resposta dentro do balão", cp.includes("Já reenviamos o seu orçamento. Obrigado!") && cp.includes("Resposta:"));
ok("a resposta do cliente não aparece para o prestador", !texto((await pegar("/prestador", prestador)).html).includes("Já reenviamos"));
c = await caixa();
ok("admin: a mensagem respondida mostra “Respondida” e a resposta", c.includes("Respondida") && c.includes("Sua resposta"));
r = await enviar("/admin/mensagens", "id", {}, { ck: admin, contem: [`name="id" value="${idCli}"`, "Marcar como resolvida"] });
ok("admin marca como resolvida", r.ok?.includes("resolvida"), JSON.stringify(r));
const idX = await idPorTexto("alert(");
r = await enviar("/admin/mensagens", "id", {}, { ck: admin, contem: [`name="id" value="${idX}"`, "Apagar"] });
ok("admin apaga uma mensagem", r.ok?.includes("apagada"), JSON.stringify(r));
ok("a mensagem apagada some da caixa", !(await caixa()).includes("alert('xss')"));

resumo();
