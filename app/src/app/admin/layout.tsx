import { Navegacao } from "@/components/Navegacao";
import { exigirSessao } from "@/lib/sessao";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await exigirSessao("admin");
  return (
    <>
      <Navegacao
        titulo="Administração"
        usuario="Desenvolvedor"
        links={[
          { href: "/admin", rotulo: "Visão geral" },
          { href: "/admin/ranking", rotulo: "Ranking" },
          { href: "/admin/revisao", rotulo: "Revisão de categorias" },
        ]}
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
