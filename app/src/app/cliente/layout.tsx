import Link from "next/link";
import { Navegacao } from "@/components/Navegacao";
import { obterCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";

export default async function ClienteLayout({ children }: LayoutProps<"/cliente">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id);
  return (
    <>
      <Navegacao
        titulo="Cliente"
        usuario={cliente?.nome ?? ""}
        links={[
          { href: "/cliente", rotulo: "Início" },
          { href: "/cliente/buscar", rotulo: "Buscar" },
          { href: "/cliente/favoritos", rotulo: "Favoritos" },
          { href: "/cliente/promocoes", rotulo: "Promoções" },
          { href: "/cliente/anuncios", rotulo: "Comprar carro" },
          { href: "/cliente/locacao", rotulo: "Alugar" },
          { href: "/cliente/os", rotulo: "Meus pedidos" },
          { href: "/cliente/conta", rotulo: "Conta" },
        ]}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 pb-24">{children}</main>
      {/* Botão vermelho fixo de Emergência (seção 4) */}
      <Link
        href="/cliente/emergencia"
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-900/40 hover:bg-red-700"
      >
        <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
        Emergência
      </Link>
    </>
  );
}
