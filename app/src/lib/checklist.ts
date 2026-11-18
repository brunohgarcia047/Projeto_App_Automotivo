// Lê do formulário os itens marcados de um checklist (caixas de marcação). Uma função só para todas as vistorias.
import type { ItemVistoria } from "./vistoria-itens";

// prefixo: usado quando o mesmo formulário tem duas vistorias (ex.: "ret_" e "dev_" na troca de veículo).
export function lerChecklist(formData: FormData, itens: ItemVistoria[], prefixo = ""): Record<string, boolean> {
  const marcados: Record<string, boolean> = {};
  for (const [chave] of itens) marcados[chave] = formData.get(`${prefixo}${chave}`) === "on";
  return marcados;
}
