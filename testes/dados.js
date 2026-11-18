// Dados do teste. Modelos de carro, marcas de peça e faixas de preço vêm do mercado brasileiro real.
// Os NOMES de pessoas e empresas são fictícios de propósito (não usamos identidades reais de terceiros).
//
// FONTES (pesquisa em 18/11/2026):
//  - Ranking de vendas 2026 (Fenabrave, 1º semestre): Strada, Polo, T-Cross, Argo, Onix, Tera, HB20, BYD Dolphin Mini.
//  - Tabela FIPE (agregador tabelafipebrasil.com): Onix 2026 R$ 81.203 a 106.200; HB20 Comfort 1.0 R$ 90.440; Gol 2022 R$ 57.975; Strada Ultra Turbo R$ 147.656.
//  - Filtro de óleo Mann W 6610 (HB20) R$ 27,40 e Mann W 7125 (Gol) R$ 26,72 (anúncios do Mercado Livre); óleo 5W-30 R$ 36,90 o litro (loja de ferramentas).
//  - Troca de óleo com filtro e mão de obra: R$ 100 a 300 em oficinas, R$ 400 a 700 em concessionárias.
//  - Alinhamento R$ 80 a 200; balanceamento R$ 50 a 150; pacote R$ 120 a 350 (Webmotors). Pneu 185/65 R15: R$ 300 a 850 (Dunlop R$ 473 a 678).
//  - Demais preços de peça: ESTIMATIVA DE MERCADO (a busca não encontrou preço publicado). Marcados com est:true.

// ---------- geradores de documento válidos (só para teste) ----------
function cpf(n) {
  const base = String(100000000 + n * 7919).slice(0, 9).split("").map(Number);
  const dv = (arr) => { const s = arr.reduce((a, v, i) => a + v * (arr.length + 1 - i), 0); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  const d1 = dv(base), d2 = dv([...base, d1]);
  const t = [...base, d1, d2].join("");
  return `${t.slice(0, 3)}.${t.slice(3, 6)}.${t.slice(6, 9)}-${t.slice(9)}`;
}
function cnpj(n) {
  const base = (String(10000000 + n * 104729) + "0001").slice(0, 12).split("").map(Number);
  const dv = (arr) => { const pesos = arr.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; const s = arr.reduce((a, v, i) => a + v * pesos[i], 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  const d1 = dv(base), d2 = dv([...base, d1]);
  const t = [...base, d1, d2].join("");
  return `${t.slice(0, 2)}.${t.slice(2, 5)}.${t.slice(5, 8)}/${t.slice(8, 12)}-${t.slice(12)}`;
}

const SENHA = "teste1234"; // senha de todos os perfis de teste

// ---------- clientes e veículos ----------
// porte: compacto | hatch | sedan | suv | picape (valores do cadastro de veículo)
const CLIENTES = [
  { chave: "mariana", nome: "Mariana Alves Duarte", cidade: "Florianópolis", tel: "(48) 99811-2034", email: "mariana.duarte@exemplo.com",
    veiculos: [["Fiat", "Strada Freedom 1.3 CD", 2024, 18400, "picape", "RKA4B21"], ["BYD", "Dolphin Mini", 2025, 6200, "compacto", "RKA5C32"]] },
  { chave: "rodrigo", nome: "Rodrigo Pacheco Lemos", cidade: "Blumenau", tel: "(47) 99702-5518", email: "rodrigo.lemos@exemplo.com",
    veiculos: [["Volkswagen", "Polo Track 1.0 MPI", 2024, 22100, "hatch", "QWE1F45"]] },
  { chave: "luciana", nome: "Luciana Ferreira Brandt", cidade: "Joinville", tel: "(47) 99655-3321", email: "luciana.brandt@exemplo.com",
    veiculos: [["Volkswagen", "T-Cross 200 TSI", 2023, 41500, "suv", "QWF2G56"]] },
  { chave: "anderson", nome: "Anderson Kuhn", cidade: "Blumenau", tel: "(47) 99123-7788", email: "anderson.kuhn@exemplo.com",
    veiculos: [["Chevrolet", "Onix LT 1.0", 2022, 57300, "hatch", "RLB3H67"]] },
  { chave: "patricia", nome: "Patrícia Gomes Siqueira", cidade: "São José", tel: "(48) 99244-9012", email: "patricia.siqueira@exemplo.com",
    veiculos: [["Fiat", "Argo Drive 1.0", 2023, 33900, "hatch", "RMC4J78"], ["Hyundai", "HB20 Comfort 1.0", 2023, 29800, "hatch", "RMC5K89"]] },
  { chave: "felipe", nome: "Felipe Schmitt", cidade: "Itajaí", tel: "(47) 99388-1450", email: "felipe.schmitt@exemplo.com",
    veiculos: [["Volkswagen", "Gol 1.0 Mi", 2022, 64800, "compacto", "RMD6L90"]] },
  { chave: "carolina", nome: "Carolina Dias Mendonça", cidade: "Florianópolis", tel: "(48) 99477-6603", email: "carolina.mendonca@exemplo.com",
    veiculos: [["Toyota", "Corolla XEi 2.0", 2020, 71200, "sedan", "RME7M01"]] },
  { chave: "marcelo", nome: "Marcelo Teixeira Borges", cidade: "Blumenau", tel: "(47) 99566-0987", email: "marcelo.borges@exemplo.com",
    veiculos: [["Toyota", "Hilux SRV 2.8 Diesel", 2021, 88700, "picape", "RMF8N12"]] },
  { chave: "juliana", nome: "Juliana Rocha Weber", cidade: "Palhoça", tel: "(48) 99833-4412", email: "juliana.weber@exemplo.com",
    veiculos: [["Honda", "Civic EXL 2.0", 2019, 92300, "sedan", "RMG9P23"], ["Renault", "Kwid Zen 1.0", 2021, 47800, "compacto", "RMG0Q34"]] },
  { chave: "thiago", nome: "Thiago Bittencourt Lins", cidade: "Joinville", tel: "(47) 99244-3070", email: "thiago.lins@exemplo.com",
    veiculos: [["Jeep", "Compass Longitude 1.3 Turbo", 2020, 76400, "suv", "RMH1R45"], ["Fiat", "Toro Freedom 1.8", 2022, 38100, "picape", "RMH2S56"]] },
  { chave: "garagem", nome: "Vale Motors Multimarcas", cidade: "Blumenau", tel: "(47) 3322-5090", email: "contato@valemotors.exemplo.com", garagem: true, cnpjIdx: 901,
    veiculos: [["Ford", "Ka SE 1.0", 2018, 61200, "compacto", "QXA3T67"], ["Chevrolet", "S10 LT 2.8 Diesel", 2019, 98400, "picape", "QXA4U78"], ["Volkswagen", "Tera Comfortline", 2025, 12900, "suv", "QXA5V89"]] },
  { chave: "premium", nome: "Fernanda Rosa Becker", cidade: "Florianópolis", tel: "(48) 99122-7765", email: "fernanda.becker@exemplo.com",
    veiculos: [["Volkswagen", "Polo GTS 1.4 TSI", 2022, 35600, "hatch", "RJI3W90"]] },
];

// ---------- prestadores ----------
// [chave, nome, categoria, cidade, telefone, valor_hora, descricao, especialidades]
const PRESTADORES = [
  ["garcia", "Mecânica Garcia & Filhos", "oficina", "Blumenau", "(47) 3333-1101", 130, "Mecânica geral, freios, suspensão e revisões de fábrica. Atendemos Volkswagen, Fiat, Chevrolet e Hyundai.", ["Volkswagen", "Fiat", "Chevrolet", "Hyundai", "Freios", "Suspensão", "Revisão"]],
  ["rotasul", "Centro Automotivo Rota Sul", "oficina", "Joinville", "(47) 3434-2202", 115, "Centro automotivo com scanner, alinhamento e injeção eletrônica.", ["Toyota", "Honda", "Jeep", "Injeção eletrônica", "Scanner"]],
  ["bavaria", "Garagem Bavária Performance", "oficina", "Florianópolis", "(48) 3244-3303", 190, "Especializada em importados e linha turbo/TSI. Câmbio automático e diagnóstico avançado.", ["BMW", "Mercedes", "Volkswagen TSI", "Câmbio automático", "Turbo"]],
  ["volt", "Auto Elétrica Volt Sul", "eletrica", "Blumenau", "(47) 3322-4404", 110, "Baterias, alternadores, iluminação LED, alarmes e vidros elétricos. Socorro de bateria no local.", ["Bateria", "Alternador", "Iluminação", "Alarme", "Vidro elétrico"]],
  ["espuma", "Lava Jato Espuma Azul", "lavacao", "Blumenau", "(47) 3355-5505", 70, "Lavagem simples, completa, higienização interna e polimento.", ["Lavagem", "Higienização", "Polimento"]],
  ["vitrifica", "Estética & Cia Vitrificação", "lavacao", "Florianópolis", "(48) 3266-6606", 100, "Estética automotiva premium: vitrificação cerâmica, polimento técnico e PPF.", ["Vitrificação", "Polimento", "PPF", "Higienização"]],
  ["pneus101", "Pneus Rota 101", "pneus", "Itajaí", "(47) 3344-7707", 85, "Pneus novos das principais marcas, alinhamento, balanceamento e cambagem. Encaixe sem agendamento.", ["Pneus", "Alinhamento", "Balanceamento"]],
  ["cores", "Funilaria Cores do Vale", "lataria", "Blumenau", "(47) 3366-8808", 140, "Funilaria e pintura com cabine, micropintura e martelinho de ouro.", ["Pintura", "Funilaria", "Martelinho", "Micropintura"]],
  ["expressnorte", "Pintura Express Norte", "lataria", "Joinville", "(47) 3477-9909", 120, "Pintura de peças, polimento de faróis e retoques com preço tabelado.", ["Pintura", "Retoque", "Polimento técnico"]],
  ["vision", "Vision Insulfilm & Som", "som_insulfilm", "Florianópolis", "(48) 3277-1010", 95, "Insulfilm automotivo, som, multimídia, sensores de ré e alarmes.", ["Insulfilm", "Som", "Multimídia", "Sensor de ré"]],
  ["clima", "Clima Frio Car", "ar_condicionado", "São José", "(48) 3288-1111", 105, "Higienização, carga de gás, troca de compressor e filtro de cabine.", ["Higienização", "Carga de gás", "Compressor", "Filtro de cabine"]],
  ["resgate", "Resgate 24h Guincho", "guincho", "Blumenau", "(47) 99900-1212", 0, "Guincho plataforma 24 horas, pane seca, troca de pneu e chaveiro.", ["Plataforma", "Pane seca", "Pneu", "Chaveiro"]],
  ["autopecas", "AutoPeças Sul Brasil", "autopeca", "Blumenau", "(47) 3399-1313", 0, "Autopeça parceira: peças originais, primeira linha e econômicas para oficinas e clientes.", ["Peças", "Filtros", "Freios", "Baterias"]],
  ["posto", "Posto Vale Combustíveis", "posto", "Blumenau", "(47) 3388-1414", 0, "Posto com conveniência, calibragem grátis e ponto de recarga elétrica.", ["Gasolina", "Etanol", "Diesel", "Recarga elétrica"]],
  ["despachante", "Despachante Transit Fácil", "despachante", "Blumenau", "(47) 3311-1515", 0, "Transferência, licenciamento, segunda via e intenção de venda.", ["Transferência", "Licenciamento", "Intenção de venda"]],
  ["vistoria", "Check Car Vistorias", "vistoria", "Blumenau", "(47) 3300-1616", 0, "Vistoria cautelar, condicionada e de transferência com laudo na hora.", ["Cautelar", "Condicionada", "Transferência"]],
];

// ---------- estoque por prestador ----------
// [nome, codigo, marca, linha, quantidade, unidade, custo, familia, minimo, est]  -> preço de venda é calculado (custo + margem, limitado ao teto da autopeça)
const ESTOQUE = {
  garcia: [
    ["Óleo 5W30 sintético a granel", "OL-5W30-G", "Mobil", "primeira", 160, "litro", 30.5, "Óleo 5W30 (litro)", 40, false],
    ["Filtro de óleo Mann W 6610 (HB20)", "W 6610", "Mann-Filter", "primeira", 14, "un", 19.5, "Filtro de óleo", 5, false],
    ["Filtro de óleo Mann W 7125 (Gol)", "W 7125", "Mann-Filter", "primeira", 12, "un", 19.0, "Filtro de óleo", 5, false],
    ["Filtro de ar do motor", "FA-GEN-01", "Tecfil", "economica", 9, "un", 24.0, "Filtro de ar", 4, true],
    ["Jogo de pastilhas dianteiras", "PD-FRASLE", "Fras-le", "primeira", 6, "un", 98.0, "Jogo de pastilhas dianteiras", 3, true],
    ["Disco de freio dianteiro (par)", "DF-FREMAX", "Fremax", "economica", 4, "un", 165.0, "Disco de freio dianteiro", 2, true],
    ["Amortecedor dianteiro", "AM-COFAP", "Cofap", "primeira", 6, "un", 175.0, "Amortecedor dianteiro", 2, true],
    ["Kit correia dentada", "KCD-GATES", "Gates", "primeira", 3, "un", 310.0, "Kit correia dentada", 1, true],
    ["Bateria 60Ah", "BAT-MOURA60", "Moura", "primeira", 5, "un", 395.0, "Bateria 60Ah", 2, true],
  ],
  rotasul: [
    ["Óleo 5W30 sintético a granel", "OL-5W30-LUB", "Lubrax", "economica", 120, "litro", 26.0, "Óleo 5W30 (litro)", 40, false],
    ["Filtro de óleo", "FO-TECFIL", "Tecfil", "economica", 10, "un", 14.0, "Filtro de óleo", 4, true],
    ["Jogo de pastilhas dianteiras", "PD-COBREQ", "Cobreq", "primeira", 5, "un", 105.0, "Jogo de pastilhas dianteiras", 2, true],
    ["Filtro de ar do motor", "FA-MANN", "Mann-Filter", "primeira", 6, "un", 34.0, "Filtro de ar", 3, true],
  ],
  bavaria: [
    ["Óleo 5W30 sintético a granel (longa duração)", "OL-5W30-CAS", "Castrol", "original", 90, "litro", 44.0, "Óleo 5W30 (litro)", 30, true],
    ["Filtro de óleo original", "FO-ORIG", "Mann-Filter", "original", 8, "un", 41.0, "Filtro de óleo", 3, true],
    ["Jogo de pastilhas dianteiras", "PD-BOSCH", "Bosch", "original", 4, "un", 190.0, "Jogo de pastilhas dianteiras", 2, true],
  ],
  volt: [
    ["Bateria 60Ah", "BAT-HELIAR60", "Heliar", "primeira", 8, "un", 410.0, "Bateria 60Ah", 3, true],
    ["Bateria 60Ah (linha econômica)", "BAT-ECO60", "Cral", "economica", 5, "un", 340.0, "Bateria 60Ah", 2, true],
    ["Lâmpada LED H4 (par)", "LED-H4", "Osram", "primeira", 14, "un", 105.0, "Lâmpada LED H4 (par)", 4, true],
    ["Kit vidro elétrico (par)", "KVE-UNIV", "Universal", "economica", 4, "un", 190.0, "Kit vidro elétrico (par)", 2, true],
    ["Alarme automotivo", "ALM-POSITRON", "Positron", "primeira", 6, "un", 210.0, "Alarme automotivo", 2, true],
    ["Kit farol de milha", "KFM-UNIV", "Universal", "economica", 5, "un", 95.0, "Kit farol de milha", 2, true],
  ],
  espuma: [
    ["Shampoo automotivo neutro (litro)", "SH-NEUTRO", "Vonixx", "", 40, "litro", 22.0, "", 10, true],
    ["Cera de carnaúba (pote)", "CR-CARN", "Vonixx", "", 12, "un", 38.0, "", 4, true],
    ["Hidratante de couro (frasco)", "HC-BANCO", "Autoamerica", "", 10, "un", 29.0, "", 3, true],
  ],
  vitrifica: [
    ["Vitrificador cerâmico (frasco 50 ml)", "VC-50", "Gtechniq", "", 10, "un", 240.0, "", 3, true],
    ["Composto polidor (litro)", "CP-1L", "3M", "", 6, "litro", 145.0, "", 2, true],
  ],
  pneus101: [
    ["Pneu 185/65 R15 Dunlop", "PN-DUN-18565", "Dunlop", "primeira", 16, "un", 420.0, "Pneu 185/65 R15", 8, false],
    ["Pneu 185/65 R15 (linha econômica)", "PN-ECO-18565", "Lanvigator", "economica", 12, "un", 310.0, "Pneu 185/65 R15", 8, false],
  ],
  cores: [
    ["Tinta automotiva PU (litro)", "TNT-PU-1L", "Sherwin-Williams", "primeira", 18, "litro", 118.0, "Tinta automotiva (litro)", 6, true],
    ["Tinta de retoque (unidade)", "TNT-RET", "Colorgin", "primeira", 22, "un", 24.0, "Tinta retoque (unidade)", 8, true],
  ],
  expressnorte: [
    ["Tinta automotiva PU (litro)", "TNT-PU-1L", "PPG", "economica", 12, "litro", 88.0, "Tinta automotiva (litro)", 5, true],
  ],
  vision: [
    ["Alto-falante 6 polegadas (par)", "AF6-PIO", "Pioneer", "primeira", 10, "un", 130.0, "Alto-falante 6'' (par)", 4, true],
    ["Central multimídia 7 polegadas", "CM7-PIO", "Pioneer", "primeira", 4, "un", 780.0, "Central multimídia 7''", 2, true],
    ["Kit sensor de ré", "KSR-4", "Universal", "economica", 8, "un", 70.0, "Kit sensor de ré", 3, true],
    ["Película insulfilm G20 (metro)", "INS-G20", "Solar Gard", "", 25, "metro", 32.0, "", 8, true],
  ],
  clima: [
    ["Filtro de cabine", "FC-TECFIL", "Tecfil", "economica", 12, "un", 24.0, "Filtro de cabine", 4, true],
    ["Gás refrigerante R134a (carga)", "GAS-R134", "Dupont", "primeira", 18, "un", 65.0, "Gás refrigerante R134a (carga)", 6, true],
  ],
};

// catálogo da autopeça parceira (não existe tela para cadastrar: entra direto no banco)
// [familia, linha, marca, codigo, preco, garantia_meses, estoque, seguranca, prazo_dias, est]
const CATALOGO_AUTOPECA = [
  ["Filtro de óleo", "original", "Mann-Filter", "W 6610", 36.9, 12, 40, 0, 1, false],
  ["Filtro de óleo", "primeira", "Mann-Filter", "W 7125", 26.72, 6, 60, 0, 1, false],
  ["Filtro de óleo", "economica", "Tecfil", "PSL-55", 17.5, 3, 80, 0, 1, true],
  ["Óleo 5W30 (litro)", "original", "Mobil", "Mobil1-5W30", 52.9, 12, 120, 0, 1, true],
  ["Óleo 5W30 (litro)", "primeira", "Mobil", "Super-5W30", 36.9, 6, 200, 0, 1, false],
  ["Óleo 5W30 (litro)", "economica", "Lubrax", "Lubrax-5W30", 29.9, 3, 200, 0, 1, true],
  ["Jogo de pastilhas dianteiras", "original", "Bosch", "BP-ORIG", 235, 12, 15, 1, 2, true],
  ["Jogo de pastilhas dianteiras", "primeira", "Fras-le", "FRAS-PD", 129, 6, 30, 1, 1, true],
  ["Jogo de pastilhas dianteiras", "economica", "Cobreq", "COB-PD", 89, 3, 40, 1, 1, true],
  ["Disco de freio dianteiro", "primeira", "Fremax", "FRX-DF", 249, 6, 12, 1, 2, true],
  ["Disco de freio dianteiro", "economica", "Nakata", "NK-DF", 189, 3, 14, 1, 2, true],
  ["Amortecedor dianteiro", "original", "Monroe", "MON-AM", 310, 12, 8, 1, 3, true],
  ["Amortecedor dianteiro", "primeira", "Cofap", "COF-AM", 215, 6, 16, 1, 2, true],
  ["Amortecedor dianteiro", "economica", "Nakata", "NK-AM", 158, 3, 20, 1, 2, true],
  ["Kit correia dentada", "primeira", "Gates", "GAT-KCD", 389, 12, 10, 1, 2, true],
  ["Kit correia dentada", "economica", "Dayco", "DAY-KCD", 299, 6, 14, 1, 2, true],
  ["Bateria 60Ah", "primeira", "Moura", "MOU-60", 459, 18, 18, 0, 1, true],
  ["Bateria 60Ah", "economica", "Cral", "CRAL-60", 389, 12, 14, 0, 1, true],
  ["Filtro de ar", "primeira", "Mann-Filter", "C-AR", 44, 6, 40, 0, 1, true],
  ["Filtro de ar", "economica", "Tecfil", "ARL-AR", 29, 3, 60, 0, 1, true],
  ["Filtro de cabine", "primeira", "Mann-Filter", "CU-CAB", 52, 6, 30, 0, 1, true],
  ["Filtro de cabine", "economica", "Tecfil", "ACP-CAB", 31, 3, 50, 0, 1, true],
  ["Pneu 185/65 R15", "original", "Pirelli", "P-CINT-P1", 678, 24, 16, 1, 2, false],
  ["Pneu 185/65 R15", "primeira", "Dunlop", "DUN-18565", 473, 24, 28, 1, 1, false],
  ["Pneu 185/65 R15", "economica", "Lanvigator", "LAN-18565", 330, 12, 30, 1, 1, false],
  ["Gás refrigerante R134a (carga)", "primeira", "Dupont", "R134-1", 98, 6, 30, 0, 1, true],
  ["Tinta automotiva (litro)", "primeira", "Sherwin-Williams", "SW-PU", 165, 3, 20, 0, 2, true],
  ["Tinta automotiva (litro)", "economica", "PPG", "PPG-PU", 118, 3, 24, 0, 2, true],
  ["Lâmpada LED H4 (par)", "primeira", "Osram", "OSR-H4", 169, 12, 25, 0, 1, true],
  ["Alarme automotivo", "primeira", "Positron", "POS-ALM", 289, 12, 10, 0, 2, true],
];

module.exports = { cpf, cnpj, SENHA, CLIENTES, PRESTADORES, ESTOQUE, CATALOGO_AUTOPECA };
