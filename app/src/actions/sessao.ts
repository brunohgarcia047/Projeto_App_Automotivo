"use server";

import { redirect } from "next/navigation";
import { definirSessao, limparSessao } from "@/lib/sessao";
import { criarCliente } from "@/lib/repo";
import { obterConvite, usarConvite } from "@/lib/frota-locacao";
import {
  cadastrarFrotistaComAdmin,
  cadastrarPrestador,
  documentoCadastrado,
  definirSenhaCliente,
  loginCliente,
  loginFrota,
  loginPrestador,
  type PapelLogin,
} from "@/lib/acesso";
import { CATEGORIAS, type Categoria } from "@/lib/tipos";
import { TIPO_FROTISTA_LABEL, type TipoFrotista } from "@/lib/frota-tipos";

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const papelDe = (f: FormData): PapelLogin => (texto(f, "papel") === "funcionario" ? "funcionario" : "admin");
const volta = (chave: string, erro: string) => `/?${chave}=${encodeURIComponent(erro)}`;

// ---------- Login ----------
export async function loginClienteAction(formData: FormData) {
  const r = loginCliente(texto(formData, "documento"), String(formData.get("senha") ?? ""));
  if (!r.ok) redirect(volta("erro_cliente", r.erro ?? "Não foi possível entrar."));
  await definirSessao({ perfil: "cliente", id: r.dado! });
  redirect("/cliente");
}

export async function loginPrestadorAction(formData: FormData) {
  const r = loginPrestador(texto(formData, "cnpj"), papelDe(formData), texto(formData, "nome"), String(formData.get("senha") ?? ""));
  if (!r.ok) redirect(volta("erro_prestador", r.erro ?? "Não foi possível entrar."));
  await definirSessao({ perfil: "prestador", id: r.dado!.prestadorId, funcionario: r.dado!.funcionarioId });
  redirect("/prestador");
}

export async function loginFrotaAction(formData: FormData) {
  const r = loginFrota(texto(formData, "cnpj"), papelDe(formData), texto(formData, "nome"), String(formData.get("senha") ?? ""));
  if (!r.ok) redirect(volta("erro_frota", r.erro ?? "Não foi possível entrar."));
  await definirSessao({ perfil: "frota", id: r.dado! });
  redirect("/frota");
}

// Administrador do app: botão direto, só durante os testes.
export async function entrarComoAdmin() {
  await definirSessao({ perfil: "admin", id: 0 });
  redirect("/admin");
}

export async function sair() {
  await limparSessao();
  redirect("/");
}

// ---------- Cadastros ----------
export async function cadastrarCliente(formData: FormData) {
  const nome = texto(formData, "nome");
  const telefone = texto(formData, "telefone");
  const email = texto(formData, "email");
  const documento = texto(formData, "documento");
  const cidade = texto(formData, "cidade");
  const codigo = texto(formData, "codigo_indicacao");
  const convite = texto(formData, "convite");
  const senha = String(formData.get("senha") ?? "");
  if (!nome || !telefone) redirect("/cadastro?erro=Nome+e+telefone+sao+obrigatorios");
  if (documento.replace(/\D/g, "").length < 11) redirect("/cadastro?erro=Informe+o+CPF+ou+CNPJ+completo");
  if (senha.length < 6) redirect("/cadastro?erro=A+senha+precisa+ter+pelo+menos+6+caracteres");
  if (senha !== String(formData.get("confirma") ?? "")) redirect("/cadastro?erro=As+senhas+nao+conferem");
  if (documentoCadastrado(documento)) redirect("/cadastro?erro=Este+CPF+ou+CNPJ+ja+tem+cadastro.+Entre+pela+tela+inicial");
  const id = criarCliente({ nome, telefone, email, documento, cidade, codigo_indicacao: codigo || undefined });
  definirSenhaCliente(id, senha);
  // Cliente que chegou direto na locadora: o convite (link ou QR code) já liberou o carro para o CPF dele.
  if (convite && obterConvite(convite)) {
    usarConvite(convite, id);
    await definirSessao({ perfil: "cliente", id });
    redirect("/cliente/locacao?convite=1");
  }
  await definirSessao({ perfil: "cliente", id });
  redirect("/cliente/veiculos/novo?primeiro=1");
}

export async function cadastrarPrestadorAction(formData: FormData) {
  const categoria = texto(formData, "categoria") as Categoria;
  const nome = texto(formData, "nome");
  const adminNome = texto(formData, "admin_nome");
  const senha = String(formData.get("senha") ?? "");
  const erro = (m: string) => redirect(`/cadastro/prestador?erro=${encodeURIComponent(m)}`);
  if (!nome || !adminNome) erro("Informe o nome da empresa e o nome do administrador.");
  if (!(categoria in CATEGORIAS)) erro("Escolha a categoria do serviço.");
  if (senha.length < 6) erro("A senha precisa ter pelo menos 6 caracteres.");
  if (senha !== String(formData.get("confirma") ?? "")) erro("As senhas não conferem.");
  const r = cadastrarPrestador({ nome, categoria, cnpj: texto(formData, "cnpj"), cidade: texto(formData, "cidade") || "Florianópolis", telefone: texto(formData, "telefone"), adminNome, senha });
  if (!r.ok) erro(r.erro ?? "Não foi possível cadastrar.");
  await definirSessao({ perfil: "prestador", id: r.dado! });
  redirect("/prestador");
}

export async function cadastrarFrotistaAction(formData: FormData) {
  const tipo = texto(formData, "tipo") as TipoFrotista;
  const nome = texto(formData, "nome");
  const adminNome = texto(formData, "admin_nome");
  const senha = String(formData.get("senha") ?? "");
  const erro = (m: string) => redirect(`/cadastro/frotista?erro=${encodeURIComponent(m)}`);
  if (!nome || !adminNome) erro("Informe o nome da empresa e o nome do administrador.");
  if (!(tipo in TIPO_FROTISTA_LABEL)) erro("Escolha o tipo de empresa.");
  if (senha.length < 6) erro("A senha precisa ter pelo menos 6 caracteres.");
  if (senha !== String(formData.get("confirma") ?? "")) erro("As senhas não conferem.");
  const r = cadastrarFrotistaComAdmin({ nome, tipo, cnpj: texto(formData, "cnpj"), cidade: texto(formData, "cidade") || "Florianópolis", adminNome, senha });
  if (!r.ok) erro(r.erro ?? "Não foi possível cadastrar.");
  await definirSessao({ perfil: "frota", id: r.dado! });
  redirect("/frota");
}

// Entrada com um clique pela lista de perfis de teste (/perfis-teste). Só existe fora de produção.
export async function entrarPerfilTeste(formData: FormData) {
  if (process.env.NODE_ENV === "production") redirect("/");
  const perfil = texto(formData, "perfil");
  const id = Number(formData.get("id"));
  const func = Number(formData.get("funcionario")) || undefined;
  if (perfil === "cliente" && id) { await definirSessao({ perfil: "cliente", id }); redirect("/cliente"); }
  if (perfil === "prestador" && id) { await definirSessao({ perfil: "prestador", id, funcionario: func }); redirect("/prestador"); }
  if (perfil === "frota" && id) { await definirSessao({ perfil: "frota", id }); redirect("/frota"); }
  redirect("/perfis-teste");
}
