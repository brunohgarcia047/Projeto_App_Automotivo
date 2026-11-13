import Link from "next/link";
import { redirect } from "next/navigation";
import { entrarComoAdmin, entrarComoCliente, entrarComoPrestador } from "@/actions/sessao";
import { listarClientes, listarPrestadores } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { obterSessao } from "@/lib/sessao";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Botao, Logo, classeInput } from "@/components/ui";

export default async function Home() {
  const sessao = await obterSessao();
  if (sessao?.perfil === "cliente") redirect("/cliente");
  if (sessao?.perfil === "prestador") redirect("/prestador");
  if (sessao?.perfil === "admin") redirect("/admin");

  const cfg = obterConfig();
  const clientes = listarClientes();
  const prestadores = listarPrestadores();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12">
      <div className="mb-10 text-center">
        <Logo nome={cfg.nome_app} tamanho="lg" />
        <p className="mt-4 text-lg text-texto">{cfg.slogan}</p>
        <p className="mt-1 text-sm text-texto-suave">
          Protótipo v0.3 (spec v9). Escolha com qual perfil quer entrar para testar as telas. Não há senha nesta versão.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Cliente</h2>
          <p className="mb-4 text-sm text-texto-suave">Dono do veículo (CPF ou CNPJ). Busca, agenda, compra promoções e vende o carro.</p>
          <form action={entrarComoCliente} className="space-y-3">
            <select name="id" className={classeInput}>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} {c.premium ? "(Premium)" : ""} {c.documento.includes("/") ? "(garagem)" : ""}
                </option>
              ))}
            </select>
            <Botao className="w-full">Entrar como cliente</Botao>
          </form>
          <Link href="/cadastro" className="mt-3 block text-center text-sm text-primaria hover:underline">
            Sou novo, quero me cadastrar
          </Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Prestador</h2>
          <p className="mb-4 text-sm text-texto-suave">Oficina, lavação, lataria, posto, despachante, vistoria... Painel padrão com as abas da categoria.</p>
          <form action={entrarComoPrestador} className="space-y-3">
            <select name="id" className={classeInput}>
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
          <p className="mb-4 text-sm text-texto-suave">Painel geral, aprovações, disputas, regras e taxas, aparência e métricas de qualidade.</p>
          <form action={entrarComoAdmin}>
            <Botao className="w-full" variante="secundario">Entrar como admin</Botao>
          </form>
        </Cartao>
      </div>
    </main>
  );
}
