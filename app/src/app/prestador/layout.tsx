import { Navegacao } from "@/components/Navegacao";
import { obterFuncionario, obterPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { ABAS_PRESTADOR } from "@/lib/tipos";

// Painel padrão do prestador (seção 7): programado uma vez; cada categoria liga ou desliga as abas que fazem sentido.
export default async function PrestadorLayout({ children }: LayoutProps<"/prestador">) {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id);
  const func = s.funcionario ? obterFuncionario(s.funcionario) : undefined;
  const cat = p?.categoria ?? "oficina";
  const links: { href: string; rotulo: string }[] = [{ href: "/prestador", rotulo: "Painel" }];
  if (cat === "posto") {
    links.push({ href: "/prestador/posto", rotulo: "Preços do dia" });
  } else if (cat === "vistoria") {
    links.push({ href: "/prestador/laudos", rotulo: "Laudos" });
  } else {
    links.push({ href: "/prestador/agenda", rotulo: "Agenda" });
  }
  if (func) {
    // Funcionário: vê o trabalho do dia; financeiro só com a permissão dada pelo administrador.
    if (func.pode_financeiro) links.push({ href: "/prestador/financeiro", rotulo: "Financeiro" });
    return (
      <>
        <Navegacao titulo="Prestador · funcionário" usuario={`${func.nome} · ${p?.nome ?? ""}`} links={links} />
        <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
      </>
    );
  }
  if (ABAS_PRESTADOR.chamadas.includes(cat)) links.push({ href: "/prestador/chamadas", rotulo: "Chamadas (leilão)" });
  if (ABAS_PRESTADOR.estoque.includes(cat)) links.push({ href: "/prestador/estoque", rotulo: "Estoque" });
  if (ABAS_PRESTADOR.compras.includes(cat)) links.push({ href: "/prestador/compras", rotulo: "Compras" });
  if (cat === "autopeca") links.push({ href: "/prestador/catalogo", rotulo: "Catálogo" });
  links.push({ href: "/prestador/funcionarios", rotulo: "Funcionários" });
  links.push({ href: "/prestador/financeiro", rotulo: "Financeiro" });
  links.push({ href: "/prestador/historico", rotulo: "Histórico" });
  links.push({ href: "/prestador/avaliacoes", rotulo: "Avaliações" });
  links.push({ href: "/prestador/promocoes", rotulo: "Divulgação" });
  links.push({ href: "/prestador/frotas", rotulo: "Frotas" });
  links.push({ href: "/prestador/parceiros", rotulo: "Parceiros" });
  links.push({ href: "/prestador/outros", rotulo: "Outros" });
  links.push({ href: "/prestador/perfil", rotulo: "Perfil" });
  return (
    <>
      <Navegacao titulo="Prestador" usuario={p?.nome ?? ""} links={links} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
