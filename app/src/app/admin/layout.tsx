import { Navegacao } from "@/components/Navegacao";
import { exigirSessao } from "@/lib/sessao";
import { db } from "@/lib/db";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await exigirSessao("admin");
  const novas = (db().prepare("SELECT COUNT(*) n FROM sac_mensagens WHERE status = 'nova'").get() as { n: number }).n;
  return (
    <>
      <Navegacao
        titulo="Administração"
        usuario="Desenvolvedor"
        links={[
          { href: "/admin/central", rotulo: "Central" },
          { href: "/admin/mensagens", rotulo: novas ? `Mensagens (${novas})` : "Mensagens (SAC)" },
          { href: "/admin", rotulo: "Painel geral" },
          { href: "/admin/aprovacoes", rotulo: "Aprovações" },
          { href: "/admin/base-veiculos", rotulo: "Base de veículos" },
          { href: "/admin/disputas", rotulo: "Disputas" },
          { href: "/admin/regras", rotulo: "Regras e taxas" },
          { href: "/admin/aparencia", rotulo: "Aparência" },
          { href: "/admin/frotistas", rotulo: "Frotistas" },
          { href: "/admin/ranking", rotulo: "Ranking" },
          { href: "/admin/metricas", rotulo: "Métricas de qualidade" },
        ]}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
