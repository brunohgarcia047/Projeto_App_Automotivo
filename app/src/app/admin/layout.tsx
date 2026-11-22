import { Navegacao } from "@/components/Navegacao";
import { exigirSessao } from "@/lib/sessao";
import { db } from "@/lib/db";
import Link from "next/link";
import AtualizarSozinho from "@/components/AtualizarSozinho";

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
      <AtualizarSozinho segundos={20} />
      {novas > 0 && (
        <Link href="/admin/mensagens" className="mx-auto mt-4 block w-full max-w-6xl rounded-xl bg-red-600 px-4 py-3 text-center text-sm font-bold text-white">
          💬 {novas} conversa(s) do SAC aguardando a sua resposta — toque para responder
        </Link>
      )}
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
