import { redirect } from "next/navigation";
import { Navegacao } from "@/components/Navegacao";
import { obterFrotista } from "@/lib/frota";
import { obterPolicial } from "@/lib/frota-pm";
import { exigirSessao } from "@/lib/sessao";

export default async function PolicialLayout({ children }: LayoutProps<"/policial">) {
  const s = await exigirSessao("policial");
  const p = obterPolicial(s.id);
  if (!p || !p.ativo) redirect("/");
  const f = obterFrotista(p.frotista_id);
  return (
    <>
      <Navegacao titulo={`Perfil PM · ${f?.nome ?? ""}`} usuario={`${p.nome} · ${p.registro}`} links={[{ href: "/policial", rotulo: "Minha viatura" }]} />
      <main className="mx-auto w-full max-w-xl px-4 py-6">{children}</main>
    </>
  );
}
