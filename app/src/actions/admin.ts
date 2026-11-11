"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { obterCategoriaPersonalizada, revisarCategoria } from "@/lib/repo";
import type { StatusCategoriaPersonalizada } from "@/lib/tipos";

// Seção 31: toda categoria nova passa pelo administrador antes de ficar visível ao cliente.
export async function revisarCategoriaPersonalizada(formData: FormData) {
  await exigirSessao("admin");
  const id = Number(formData.get("categoria_id"));
  const decisao = String(formData.get("decisao") ?? "");
  const resposta = String(formData.get("resposta") ?? "").trim();
  const cat = obterCategoriaPersonalizada(id);
  if (!cat) redirect("/admin/revisao");
  if (decisao === "aprovado" && cat.regulada && !cat.licenca_informada) {
    redirect("/admin/revisao?erro=Servico+regulado+exige+comprovante+de+licenca+antes+da+aprovacao");
  }
  const status = (["em_analise", "mais_dados", "aprovado"].includes(decisao) ? decisao : "mais_dados") as StatusCategoriaPersonalizada;
  revisarCategoria(id, status, resposta);
  revalidatePath("/admin/revisao");
  redirect("/admin/revisao");
}
