import { Navegacao } from "@/components/Navegacao";
import { obterPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";

export default async function PrestadorLayout({ children }: LayoutProps<"/prestador">) {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id);
  const links = [
    { href: "/prestador", rotulo: "Painel" },
    { href: "/prestador/agenda", rotulo: "Agenda" },
    { href: "/prestador/parceiros", rotulo: "Parceiros" },
    { href: "/prestador/outros", rotulo: "Outros serviços" },
  ];
  if (p?.categoria === "lataria") links.splice(2, 0, { href: "/prestador/chamadas", rotulo: "Chamadas (leilão)" });
  return (
    <>
      <Navegacao titulo="Prestador" usuario={p?.nome ?? ""} links={links} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
