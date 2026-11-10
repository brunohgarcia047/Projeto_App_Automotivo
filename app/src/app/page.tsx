import Link from "next/link";
import { redirect } from "next/navigation";
import { entrarComoAdmin, entrarComoCliente, entrarComoPrestador } from "@/actions/sessao";
import { listarClientes, listarPrestadores } from "@/lib/repo";
import { obterSessao } from "@/lib/sessao";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Botao } from "@/components/ui";

export default async function Home() {
  const sessao = await obterSessao();
  if (sessao?.perfil === "cliente") redirect("/cliente");
  if (sessao?.perfil === "prestador") redirect("/prestador");
  if (sessao?.perfil === "admin") redirect("/admin");

  const clientes = listarClientes();
  const prestadores = listarPrestadores();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold text-blue-700">AutoApp</h1>
        <p className="mt-2 text-zinc-600">
          Protótipo v0.1 da plataforma de serviços e manutenção automotiva.
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          Escolha com qual perfil quer entrar para testar as telas. Não há senha nesta versão.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Cliente</h2>
          <p className="mb-4 text-sm text-zinc-500">Dono do veículo. Cadastra o carro, pede serviços e avalia.</p>
          <form action={entrarComoCliente} className="space-y-3">
            <select name="id" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm">
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} {c.premium ? "(Premium)" : ""}
                </option>
              ))}
            </select>
            <Botao className="w-full">Entrar como cliente</Botao>
          </form>
          <Link href="/cadastro" className="mt-3 block text-center text-sm text-blue-700 hover:underline">
            Sou novo, quero me cadastrar
          </Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Prestador</h2>
          <p className="mb-4 text-sm text-zinc-500">Oficina, lavação, guincho... Recebe pedidos e monta orçamentos.</p>
          <form action={entrarComoPrestador} className="space-y-3">
            <select name="id" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm">
              {prestadores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} - {CATEGORIAS[p.categoria]}
                </option>
              ))}
            </select>
            <Botao className="w-full" variante="sucesso">Entrar como prestador</Botao>
          </form>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Administrador</h2>
          <p className="mb-4 text-sm text-zinc-500">Tela do desenvolvedor: métricas, OS e ranking.</p>
          <form action={entrarComoAdmin}>
            <Botao className="w-full" variante="secundario">Entrar como admin</Botao>
          </form>
        </Cartao>
      </div>
    </main>
  );
}
