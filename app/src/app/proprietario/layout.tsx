import { redirect } from "next/navigation";
import { Navegacao } from "@/components/Navegacao";
import { obterFrotista } from "@/lib/frota";
import { obterProprietario } from "@/lib/frota-locacao";
import { exigirSessao } from "@/lib/sessao";

export default async function ProprietarioLayout({ children }: LayoutProps<"/proprietario">) {
  const s = await exigirSessao("proprietario");
  const p = obterProprietario(s.id);
  if (!p) redirect("/");
  const f = obterFrotista(p.frotista_id);
  return (
    <>
      <Navegacao titulo={`Proprietário · ${f?.nome ?? ""}`} usuario={p.nome} links={[{ href: "/proprietario", rotulo: "Meus carros e extrato" }]} />
      <main className="mx-auto w-full max-w-4xl px-4 py-8">{children}</main>
    </>
  );
}
