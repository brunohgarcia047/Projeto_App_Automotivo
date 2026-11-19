"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { confirmarCompilacao, decidirDefeito, decidirSugestao } from "@/lib/referencia";
import { decidirCampanha, obterCategoriaPersonalizada, resolverDisputa, revisarCategoria } from "@/lib/repo";
import { salvarConfig } from "@/lib/db";
import { CONFIG_PADRAO, TEMAS_PRONTOS, type ChaveConfig } from "@/lib/config";
import type { StatusCategoriaPersonalizada } from "@/lib/tipos";

export async function revisarCategoriaPersonalizada(formData: FormData) {
  await exigirSessao("admin");
  const id = Number(formData.get("categoria_id"));
  const decisao = String(formData.get("decisao") ?? "");
  const resposta = String(formData.get("resposta") ?? "").trim();
  const cat = obterCategoriaPersonalizada(id);
  if (!cat) redirect("/admin/aprovacoes");
  if (decisao === "aprovado" && cat.regulada && !cat.licenca_informada) {
    redirect("/admin/aprovacoes?erro=Servico+regulado+exige+comprovante+de+licenca+antes+da+aprovacao");
  }
  const status = (["em_analise", "mais_dados", "aprovado"].includes(decisao) ? decisao : "mais_dados") as StatusCategoriaPersonalizada;
  revisarCategoria(id, status, resposta);
  revalidatePath("/admin/aprovacoes");
  redirect("/admin/aprovacoes");
}

export async function decidirCampanhaAction(formData: FormData) {
  await exigirSessao("admin");
  const id = Number(formData.get("campanha_id"));
  const decisao = String(formData.get("decisao"));
  if (["aprovada", "recusada", "encerrada"].includes(decisao)) decidirCampanha(id, decisao as "aprovada" | "recusada" | "encerrada");
  revalidatePath("/admin/aprovacoes");
  redirect("/admin/aprovacoes");
}

export async function resolverDisputaAction(formData: FormData) {
  await exigirSessao("admin");
  const id = Number(formData.get("disputa_id"));
  const decisao = String(formData.get("decisao") ?? "").trim();
  const efeito = String(formData.get("efeito") ?? "nenhum") as "liberar" | "estornar" | "nenhum";
  if (!decisao) redirect("/admin/disputas?erro=Escreva+a+decisao");
  resolverDisputa(id, decisao, ["liberar", "estornar", "nenhum"].includes(efeito) ? efeito : "nenhum");
  revalidatePath("/admin/disputas");
  redirect("/admin/disputas");
}

// Regras e taxas (seção 10, item 5)
export async function salvarRegras(formData: FormData) {
  await exigirSessao("admin");
  const valores: Partial<Record<ChaveConfig, string>> = {};
  for (const [k, v] of formData.entries()) {
    if (k in CONFIG_PADRAO && typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) {
      const n = Number(v);
      // Nenhuma regra ou taxa pode ser negativa; taxas e margens são frações (0 a 1).
      if (n < 0) redirect(`/admin/regras?erro=${encodeURIComponent("Valor negativo não é aceito: " + k)}`);
      if (/^(taxa_|margem_)/.test(k) && n > 1) redirect(`/admin/regras?erro=${encodeURIComponent("Taxa ou margem deve ser uma fração entre 0 e 1 (0.10 = 10%): " + k)}`);
      valores[k as ChaveConfig] = String(n);
    }
  }
  salvarConfig(valores);
  revalidatePath("/", "layout");
  redirect("/admin/regras?salvo=1");
}

// Aparência (seção 10, item 7): cores, fontes, logo e banners sem mexer no código.
export async function salvarAparencia(formData: FormData) {
  await exigirSessao("admin");
  const valores: Partial<Record<ChaveConfig, string>> = {};
  const tema = String(formData.get("tema_pronto") ?? "");
  if (tema && tema in TEMAS_PRONTOS) Object.assign(valores, TEMAS_PRONTOS[tema].valores);
  const chavesTexto: ChaveConfig[] = ["nome_app", "slogan", "fonte", "banner_titulo", "banner_texto"];
  const chavesCor: ChaveConfig[] = ["cor_fundo", "cor_superficie", "cor_superficie_2", "cor_borda", "cor_texto", "cor_texto_suave", "cor_primaria", "cor_primaria_escura", "cor_primaria_texto", "cor_destaque", "cor_destaque_2"];
  for (const k of chavesTexto) {
    const v = formData.get(k);
    if (typeof v === "string" && v.trim()) valores[k] = v.trim();
  }
  if (!tema) {
    for (const k of chavesCor) {
      const v = formData.get(k);
      if (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim())) valores[k] = v.trim();
    }
  }
  salvarConfig(valores);
  revalidatePath("/", "layout");
  redirect("/admin/aparencia?salvo=1");
}

export async function restaurarAparencia() {
  await exigirSessao("admin");
  const valores: Partial<Record<ChaveConfig, string>> = {};
  for (const k of ["nome_app", "slogan", "fonte", "banner_titulo", "banner_texto", "cor_fundo", "cor_superficie", "cor_superficie_2", "cor_borda", "cor_texto", "cor_texto_suave", "cor_primaria", "cor_primaria_escura", "cor_primaria_texto", "cor_destaque", "cor_destaque_2"] as ChaveConfig[]) {
    valores[k] = CONFIG_PADRAO[k];
  }
  salvarConfig(valores);
  revalidatePath("/", "layout");
  redirect("/admin/aparencia?salvo=1");
}

// ---------- Módulo de Frotas (admin do app) ----------
import { alternarFrotistaAtivo, atualizarConfigFrotista, criarFrotista, criarUsuarioFrota, obterFrotista, salvarModulosExtra } from "@/lib/frota";
import { MODULOS, MODULOS_PADRAO, type TipoFrotista } from "@/lib/frota-tipos";

export async function criarFrotistaAction(formData: FormData) {
  await exigirSessao("admin");
  const nome = String(formData.get("nome") ?? "").trim();
  const tipo = String(formData.get("tipo")) as TipoFrotista;
  if (!nome || !(tipo in MODULOS_PADRAO)) redirect("/admin/frotistas?erro=Informe+nome+e+tipo");
  const id = criarFrotista({
    nome,
    tipo,
    documento: String(formData.get("documento") ?? "").trim(),
    cidade: String(formData.get("cidade") ?? "").trim(),
    plano: String(formData.get("plano") ?? "mensalidade"),
    mensalidade: Number(formData.get("mensalidade")) || 0,
    condicao: String(formData.get("condicao") ?? "").trim(),
  });
  criarUsuarioFrota({ frotista_id: id, nome: `Administrador de ${nome}`, cpf: "", papel: "admin" });
  revalidatePath("/admin/frotistas");
  redirect("/admin/frotistas?criado=1");
}

// O tipo liga os módulos padrão; aqui o admin liga ou desliga módulos extras de um frotista específico.
export async function salvarModulosFrotista(formData: FormData) {
  await exigirSessao("admin");
  const id = Number(formData.get("frotista_id"));
  const f = obterFrotista(id);
  if (!f) redirect("/admin/frotistas");
  const extra: Record<string, boolean> = {};
  for (const m of Object.keys(MODULOS)) {
    const ligado = formData.get(`modulo_${m}`) === "on";
    if (ligado !== MODULOS_PADRAO[f.tipo].includes(m)) extra[m] = ligado;
  }
  salvarModulosExtra(id, extra);
  atualizarConfigFrotista(id, {
    plano: String(formData.get("plano") ?? f.plano),
    mensalidade: Number(formData.get("mensalidade")) || 0,
    condicao: String(formData.get("condicao") ?? ""),
  });
  revalidatePath("/admin/frotistas");
  redirect("/admin/frotistas?salvo=1");
}

export async function alternarFrotistaAtivoAction(formData: FormData) {
  await exigirSessao("admin");
  alternarFrotistaAtivo(Number(formData.get("frotista_id")));
  revalidatePath("/admin/frotistas");
  redirect("/admin/frotistas");
}

// ---------- Base de referência de veículos ----------
export async function decidirSugestaoAction(formData: FormData) {
  await exigirSessao("admin");
  decidirSugestao(Number(formData.get("sugestao_id")), String(formData.get("decisao")) === "aprovar");
  revalidatePath("/admin/base-veiculos");
  redirect("/admin/base-veiculos");
}

export async function decidirDefeitoAction(formData: FormData) {
  await exigirSessao("admin");
  decidirDefeito(Number(formData.get("defeito_id")), String(formData.get("decisao")) === "aprovar");
  revalidatePath("/admin/base-veiculos");
  redirect("/admin/base-veiculos");
}

export async function conferirCompilacaoAction(formData: FormData) {
  await exigirSessao("admin");
  const origem = String(formData.get("origem"));
  if (origem !== "donos" && origem !== "mecanicos") redirect("/admin/base-veiculos?erro=Escolha+a+fonte+usada+na+conferencia");
  confirmarCompilacao(Number(formData.get("defeito_id")), origem);
  revalidatePath("/admin/base-veiculos");
  redirect("/admin/base-veiculos");
}
