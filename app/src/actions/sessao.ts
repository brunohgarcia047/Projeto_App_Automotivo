"use server";

import { redirect } from "next/navigation";
import { definirSessao, limparSessao } from "@/lib/sessao";
import { criarCliente, obterCliente, obterPrestador } from "@/lib/repo";
import { obterUsuarioFrota } from "@/lib/frota";
import { obterConvite, obterProprietario, usarConvite } from "@/lib/frota-locacao";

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

export async function entrarComoFrota(formData: FormData) {
  const id = Number(formData.get("id"));
  const u = obterUsuarioFrota(id);
  if (!u || !u.ativo) redirect("/");
  await definirSessao({ perfil: "frota", id });
  redirect("/frota");
}

export async function entrarComoProprietario(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!obterProprietario(id)) redirect("/");
  await definirSessao({ perfil: "proprietario", id });
  redirect("/proprietario");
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
  const convite = String(formData.get("convite") ?? "").trim();
  if (!nome || !telefone) redirect("/cadastro?erro=Nome+e+telefone+sao+obrigatorios");
  const id = criarCliente({ nome, telefone, email, documento, cidade, codigo_indicacao: codigo || undefined });
  // Cliente que chegou direto na locadora: o convite (link ou QR code) já liberou o carro para o CPF dele.
  if (convite && obterConvite(convite)) {
    usarConvite(convite, id);
    await definirSessao({ perfil: "cliente", id });
    redirect("/cliente/locacao?convite=1");
  }
  await definirSessao({ perfil: "cliente", id });
  redirect("/cliente/veiculos/novo?primeiro=1");
}
