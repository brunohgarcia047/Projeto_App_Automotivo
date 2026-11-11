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
          { href: "/cliente/prestadores", rotulo: "Buscar serviços" },
          { href: "/cliente/chamadas", rotulo: "Lataria (leilão)" },
          { href: "/cliente/outros", rotulo: "Outros" },
          { href: "/cliente/os", rotulo: "Meus pedidos" },
        ]}
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
