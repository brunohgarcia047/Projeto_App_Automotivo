// Login por CPF/CNPJ + senha (cliente, prestador e frotista) e os vínculos entre perfis:
// o policial e o proprietário de carro da locadora entram pelo login de Cliente (mesmo CPF).
import { db } from "./db";
import { conferirSenha, hashSenha } from "./senha";
import { criarFrotista, criarUsuarioFrota } from "./frota";
import { coordenadasCidade } from "./repo";
import type { PapelFrota, TipoFrotista } from "./frota-tipos";
import type { Categoria } from "./tipos";

export const soDigitos = (t: string) => t.replace(/\D/g, "");
const norm = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const agora = () => new Date().toISOString();

export type PapelLogin = "admin" | "funcionario";
export interface Resultado<T> { ok: boolean; erro?: string; dado?: T }

// ---------- Cliente (CPF ou CNPJ de garagem + senha) ----------
export function loginCliente(documento: string, senha: string): Resultado<number> {
  const dig = soDigitos(documento);
  if (dig.length < 11) return { ok: false, erro: "Informe o CPF completo." };
  const linhas = db().prepare("SELECT id, documento, senha_hash FROM clientes WHERE documento != ''").all() as unknown as { id: number; documento: string; senha_hash: string }[];
  const c = linhas.find((x) => soDigitos(x.documento) === dig);
  if (!c || !c.senha_hash || !conferirSenha(senha, c.senha_hash)) return { ok: false, erro: "CPF ou senha incorretos." };
  return { ok: true, dado: c.id };
}

export function documentoCadastrado(documento: string): boolean {
  const dig = soDigitos(documento);
  const linhas = db().prepare("SELECT documento FROM clientes WHERE documento != ''").all() as unknown as { documento: string }[];
  return linhas.some((x) => soDigitos(x.documento) === dig);
}

export function definirSenhaCliente(id: number, senha: string) {
  db().prepare("UPDATE clientes SET senha_hash = ? WHERE id = ?").run(hashSenha(senha), id);
}

export function clientePorDocumento(documento: string): { id: number; senha_hash: string } | undefined {
  const dig = soDigitos(documento);
  const linhas = db().prepare("SELECT id, documento, senha_hash FROM clientes WHERE documento != ''").all() as unknown as { id: number; documento: string; senha_hash: string }[];
  return linhas.find((x) => soDigitos(x.documento) === dig);
}

// ---------- Prestador (CNPJ + Admin ou Funcionário) ----------
export function loginPrestador(cnpj: string, papel: PapelLogin, nome: string, senha: string): Resultado<{ prestadorId: number; funcionarioId?: number }> {
  const dig = soDigitos(cnpj);
  const erroGeral = "CNPJ, nome ou senha incorretos.";
  if (dig.length < 14) return { ok: false, erro: "Informe o CNPJ completo." };
  const todos = db().prepare("SELECT id, documento, admin_nome, admin_senha_hash FROM prestadores WHERE documento != '' AND frotista_id IS NULL").all() as unknown as { id: number; documento: string; admin_nome: string; admin_senha_hash: string }[];
  const p = todos.find((x) => soDigitos(x.documento) === dig);
  if (!p) return { ok: false, erro: erroGeral };
  if (papel === "admin") {
    if (!p.admin_senha_hash || norm(p.admin_nome) !== norm(nome) || !conferirSenha(senha, p.admin_senha_hash)) return { ok: false, erro: erroGeral };
    return { ok: true, dado: { prestadorId: p.id } };
  }
  const funcs = db().prepare("SELECT id, nome, senha_hash FROM funcionarios WHERE prestador_id = ? AND ativo = 1 AND senha_hash != ''").all(p.id) as unknown as { id: number; nome: string; senha_hash: string }[];
  const f = funcs.find((x) => norm(x.nome) === norm(nome));
  if (!f || !conferirSenha(senha, f.senha_hash)) return { ok: false, erro: erroGeral };
  return { ok: true, dado: { prestadorId: p.id, funcionarioId: f.id } };
}

export function cadastrarPrestador(d: { nome: string; categoria: Categoria; cnpj: string; cidade: string; telefone: string; adminNome: string; senha: string }): Resultado<number> {
  const dig = soDigitos(d.cnpj);
  if (dig.length < 14) return { ok: false, erro: "Informe o CNPJ completo (14 números)." };
  const existe = (db().prepare("SELECT documento FROM prestadores WHERE documento != ''").all() as unknown as { documento: string }[]).some((x) => soDigitos(x.documento) === dig);
  const existeF = (db().prepare("SELECT documento FROM frotistas").all() as unknown as { documento: string }[]).some((x) => soDigitos(x.documento) === dig);
  if (existe || existeF) return { ok: false, erro: "Este CNPJ já está cadastrado." };
  const c = coordenadasCidade(d.cidade);
  const r = db()
    .prepare(
      `INSERT INTO prestadores (nome, categoria, cidade, telefone, lat, lng, valor_hora, patrocinado, novo, descricao, especialidades, tempo_resposta_min, agenda_aberta, documento, admin_nome, admin_senha_hash, criado_em)
       VALUES (?,?,?,?,?,?,0,0,1,'','[]',30,1,?,?,?,?)`
    )
    .run(d.nome, d.categoria, d.cidade, d.telefone, c.lat, c.lng, d.cnpj, d.adminNome, hashSenha(d.senha), agora());
  return { ok: true, dado: Number(r.lastInsertRowid) };
}

export function definirSenhaFuncionario(id: number, senha: string) {
  db().prepare("UPDATE funcionarios SET senha_hash = ? WHERE id = ?").run(hashSenha(senha), id);
}

// ---------- Frotista (CNPJ + Admin ou Funcionário) ----------
export function loginFrota(cnpj: string, papel: PapelLogin, nome: string, senha: string): Resultado<number> {
  const dig = soDigitos(cnpj);
  const erroGeral = "CNPJ, nome ou senha incorretos.";
  if (dig.length < 14) return { ok: false, erro: "Informe o CNPJ completo." };
  const empresas = db().prepare("SELECT id, documento FROM frotistas WHERE ativo = 1").all() as unknown as { id: number; documento: string }[];
  const f = empresas.find((x) => soDigitos(x.documento) === dig);
  if (!f) return { ok: false, erro: erroGeral };
  const papeis: PapelFrota[] = papel === "admin" ? ["admin", "comando"] : ["mecanico"];
  const us = db().prepare("SELECT id, nome, papel, senha_hash FROM usuarios_frota WHERE frotista_id = ? AND ativo = 1 AND senha_hash != ''").all(f.id) as unknown as { id: number; nome: string; papel: PapelFrota; senha_hash: string }[];
  const u = us.find((x) => papeis.includes(x.papel) && norm(x.nome) === norm(nome));
  if (!u || !conferirSenha(senha, u.senha_hash)) return { ok: false, erro: erroGeral };
  return { ok: true, dado: u.id };
}

export function definirSenhaUsuarioFrota(id: number, senha: string) {
  db().prepare("UPDATE usuarios_frota SET senha_hash = ? WHERE id = ?").run(hashSenha(senha), id);
}

export function cadastrarFrotistaComAdmin(d: { nome: string; tipo: TipoFrotista; cnpj: string; cidade: string; adminNome: string; senha: string }): Resultado<number> {
  const dig = soDigitos(d.cnpj);
  if (dig.length < 14) return { ok: false, erro: "Informe o CNPJ completo (14 números)." };
  const existe = (db().prepare("SELECT documento FROM frotistas").all() as unknown as { documento: string }[]).some((x) => soDigitos(x.documento) === dig);
  const existeP = (db().prepare("SELECT documento FROM prestadores WHERE documento != ''").all() as unknown as { documento: string }[]).some((x) => soDigitos(x.documento) === dig);
  if (existe || existeP) return { ok: false, erro: "Este CNPJ já está cadastrado." };
  const id = criarFrotista({ nome: d.nome, tipo: d.tipo, documento: d.cnpj, cidade: d.cidade, plano: "teste gratuito", mensalidade: 0, condicao: "Cadastro pelo app. As condições comerciais serão combinadas com a equipe." });
  const uid = criarUsuarioFrota({ frotista_id: id, nome: d.adminNome, cpf: "", papel: "admin" });
  definirSenhaUsuarioFrota(uid, d.senha);
  return { ok: true, dado: uid };
}

// ---------- Policial e proprietário: acessam pelo login de Cliente (mesmo CPF) ----------
export function policialDoCliente(clienteId: number): { id: number } | undefined {
  const c = db().prepare("SELECT documento FROM clientes WHERE id = ?").get(clienteId) as { documento: string } | undefined;
  if (!c || !c.documento) return undefined;
  const dig = soDigitos(c.documento);
  const ps = db().prepare("SELECT id, cpf FROM policiais WHERE ativo = 1 AND senha_hash != '' AND cpf != ''").all() as unknown as { id: number; cpf: string }[];
  return ps.find((p) => soDigitos(p.cpf) === dig);
}

export function proprietarioDoCliente(clienteId: number): { id: number } | undefined {
  const c = db().prepare("SELECT documento FROM clientes WHERE id = ?").get(clienteId) as { documento: string } | undefined;
  if (!c || !c.documento) return undefined;
  const dig = soDigitos(c.documento);
  const ps = db().prepare("SELECT id, cpf FROM proprietarios WHERE cpf != ''").all() as unknown as { id: number; cpf: string }[];
  return ps.find((p) => soDigitos(p.cpf) === dig);
}
