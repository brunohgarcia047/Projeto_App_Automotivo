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
