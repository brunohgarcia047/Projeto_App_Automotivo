import { Navegacao } from "@/components/Navegacao";
import { obterFrotista } from "@/lib/frota";
import { exigirPolicial } from "@/lib/sessao-frota";

export default async function PolicialLayout({ children }: LayoutProps<"/policial">) {
  const p = await exigirPolicial();
  const f = obterFrotista(p.frotista_id);
  return (
    <>
      <Navegacao titulo={`Perfil PM · ${f?.nome ?? ""}`} usuario={`${p.nome} · ${p.registro}`} links={[{ href: "/policial", rotulo: "Minha viatura" }, { href: "/cliente", rotulo: "Voltar ao meu perfil" }]} />
      <main className="mx-auto w-full max-w-xl px-4 py-6">{children}</main>
    </>
  );
}
