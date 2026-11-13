"use server";

import { redirect } from "next/navigation";
import { definirSessao, limparSessao } from "@/lib/sessao";
import { criarCliente, obterCliente, obterPrestador } from "@/lib/repo";

export async function entrarComoCliente(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!obterCliente(id)) redirect("/");
  await definirSessao({ perfil: "cliente", id });
  redirect("/cliente");
}

export async function entrarComoPrestador(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!obterPrestador(id)) redirect("/");
  await definirSessao({ perfil: "prestador", id });
  redirect("/prestador");
}

export async function entrarComoAdmin() {
  await definirSessao({ perfil: "admin", id: 0 });
  redirect("/admin");
}

export async function sair() {
  await limparSessao();
  redirect("/");
}

export async function cadastrarCliente(formData: FormData) {
  const nome = String(formData.get("nome") ?? "").trim();
  const telefone = String(formData.get("telefone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const documento = String(formData.get("documento") ?? "").trim();
  const cidade = String(formData.get("cidade") ?? "").trim();
  const codigo = String(formData.get("codigo_indicacao") ?? "").trim();
  if (!nome || !telefone) redirect("/cadastro?erro=Nome+e+telefone+sao+obrigatorios");
  const id = criarCliente({ nome, telefone, email, documento, cidade, codigo_indicacao: codigo || undefined });
  await definirSessao({ perfil: "cliente", id });
  redirect("/cliente/veiculos/novo?primeiro=1");
}
