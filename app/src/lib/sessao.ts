// "Login" simplificado do protótipo: um cookie diz quem está usando o app.
// Em produção isso vira autenticação de verdade (senha, código por SMS etc.).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Perfil } from "./tipos";

export interface Sessao {
  perfil: Perfil;
  id: number;
  funcionario?: number; // prestador: quando quem entrou é funcionário (e não o admin)
}

export async function obterSessao(): Promise<Sessao | null> {
  const loja = await cookies();
  const bruto = loja.get("sessao")?.value;
  if (!bruto) return null;
  try {
    const s = JSON.parse(bruto) as Sessao;
    if (!s.perfil) return null;
    return s;
  } catch {
    return null;
  }
}

export async function exigirSessao(perfil: Perfil): Promise<Sessao> {
  const s = await obterSessao();
  if (!s || s.perfil !== perfil) redirect("/");
  return s;
}

export async function definirSessao(s: Sessao) {
  const loja = await cookies();
  loja.set("sessao", JSON.stringify(s), { path: "/", httpOnly: true, sameSite: "lax" });
}

export async function limparSessao() {
  const loja = await cookies();
  loja.delete("sessao");
}

// Telas e ações só do dono da conta de prestador: funcionário é mandado de volta ao painel.
export async function exigirDono(): Promise<Sessao> {
  const s = await exigirSessao("prestador");
  if (s.funcionario) redirect("/prestador");
  return s;
}

// Financeiro: o dono sempre; funcionário só se o administrador deu a permissão (e ele estiver ativo).
export async function exigirFinanceiro(): Promise<Sessao> {
  const s = await exigirSessao("prestador");
  if (s.funcionario) {
    const { obterFuncionario } = await import("./repo");
    const f = obterFuncionario(s.funcionario);
    if (!f || !f.ativo || !f.pode_financeiro) redirect("/prestador");
  }
  return s;
}
