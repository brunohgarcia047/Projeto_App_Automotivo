// Contexto do usuário de frotista logado: usuário, empresa, módulos ligados e permissões do papel.
import { redirect } from "next/navigation";
import { exigirSessao } from "./sessao";
import { policialDoCliente } from "./acesso";
import { obterPolicial } from "./frota-pm";
import { modulosAtivos, obterFrotista, obterUsuarioFrota, permissoesDe } from "./frota";
import type { Frotista, Permissoes, UsuarioFrota } from "./frota-tipos";

export interface ContextoFrota {
  usuario: UsuarioFrota;
  frota: Frotista;
  modulos: string[];
  perm: Permissoes;
}

// modulo: exige que o módulo esteja ligado para este frotista. permissao: exige a permissão do papel.
export async function exigirFrota(opcoes: { modulo?: string; permissao?: keyof Permissoes } = {}): Promise<ContextoFrota> {
  const s = await exigirSessao("frota");
  const usuario = obterUsuarioFrota(s.id);
  const frota = usuario ? obterFrotista(usuario.frotista_id) : undefined;
  if (!usuario || !frota || !usuario.ativo || !frota.ativo) redirect("/");
  const modulos = modulosAtivos(frota);
  const perm = permissoesDe(usuario.papel);
  if (opcoes.modulo && !modulos.includes(opcoes.modulo)) redirect("/frota");
  if (opcoes.permissao && !perm[opcoes.permissao]) redirect("/frota");
  return { usuario, frota, modulos, perm };
}

// Cadastro de policiais, ativação e contato do mecânico: tarefa do comando (consulta no resto) ou do administrador.
export async function exigirComando(): Promise<ContextoFrota> {
  const ctx = await exigirFrota({ modulo: "turno" });
  if (ctx.usuario.papel !== "comando" && !ctx.perm.gestao) redirect("/frota");
  return ctx;
}

// O policial entra pelo login de Cliente (CPF e senha). Se o CPF tem perfil PM ativo, ele vê as viaturas.
export async function exigirPolicial() {
  const s = await exigirSessao("cliente");
  const achado = policialDoCliente(s.id);
  const p = achado ? obterPolicial(achado.id) : undefined;
  if (!p || !p.ativo) redirect("/cliente");
  return p;
}
