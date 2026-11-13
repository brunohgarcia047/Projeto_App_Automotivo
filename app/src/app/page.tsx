import Link from "next/link";
import { redirect } from "next/navigation";
import { entrarComoAdmin, entrarComoCliente, entrarComoFrota, entrarComoPrestador, entrarComoProprietario } from "@/actions/sessao";
import { listarTodosProprietarios } from "@/lib/frota-locacao";
import { entrarComoPolicial } from "@/actions/frota-pm";
import { listarTodosPoliciais } from "@/lib/frota-pm";
import { listarTodosUsuariosFrota } from "@/lib/frota";
import { PAPEL_LABEL } from "@/lib/frota-tipos";
import { listarClientes, listarPrestadores } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { obterSessao } from "@/lib/sessao";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Botao, Logo, classeInput } from "@/components/ui";

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const sessao = await obterSessao();
  if (sessao?.perfil === "cliente") redirect("/cliente");
  if (sessao?.perfil === "prestador") redirect("/prestador");
  if (sessao?.perfil === "admin") redirect("/admin");
  if (sessao?.perfil === "frota") redirect("/frota");
  if (sessao?.perfil === "proprietario") redirect("/proprietario");

  const cfg = obterConfig();
  const clientes = listarClientes();
  const prestadores = listarPrestadores();
  const usuariosFrota = listarTodosUsuariosFrota();
  const proprietarios = listarTodosProprietarios();
  const policiais = listarTodosPoliciais();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12">
      <div className="mb-10 text-center">
        <Logo nome={cfg.nome_app} tamanho="lg" />
        <p className="mt-4 text-lg text-texto">{cfg.slogan}</p>
        <p className="mt-1 text-sm text-texto-suave">
          Protótipo v0.3 (spec v9). Escolha com qual perfil quer entrar para testar as telas. Não há senha nesta versão.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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
          <h2 className="mb-1 text-lg font-semibold">Frotista</h2>
          <p className="mb-4 text-sm text-texto-suave">Locadora, órgão público ou empresa com frota. Módulo de Frotas com os perfis de administrador e mecânico.</p>
          <form action={entrarComoFrota} className="space-y-3">
            <select name="id" className={classeInput}>
              {usuariosFrota.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.frotista_nome} · {u.nome} ({PAPEL_LABEL[u.papel]})
                </option>
              ))}
            </select>
            <Botao className="w-full" variante="secundario">Entrar como frotista</Botao>
          </form>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Policial (perfil PM)</h2>
          <p className="mb-4 text-sm text-texto-suave">Acesso só às viaturas, com senha criada pelo convite do comando. Senha dos exemplos ativados: pm1234.</p>
          {sp.erro_pm && <p className="mb-2 rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-xs text-red-300">{String(sp.erro_pm)}</p>}
          {sp.ativado && <p className="mb-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-emerald-300">Acesso ativado. Entre com a senha criada.</p>}
          <form action={entrarComoPolicial} className="space-y-3">
            <select name="id" className={classeInput}>
              {policiais.map((x) => (
                <option key={x.id} value={x.id}>{x.nome} · {x.registro}</option>
              ))}
            </select>
            <input name="senha" type="password" placeholder="Senha" className={classeInput} />
            <Botao className="w-full" variante="secundario">Entrar como policial</Botao>
          </form>
          <Link href="/ativar" className="mt-2 block text-center text-xs text-primaria hover:underline">Tenho um convite para ativar</Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-semibold">Proprietário de veículo</h2>
          <p className="mb-4 text-sm text-texto-suave">Dono de carro alugado pela locadora. Só consulta: seus carros e o extrato semanal.</p>
          <form action={entrarComoProprietario} className="space-y-3">
            <select name="id" className={classeInput}>
              {proprietarios.map((x) => (
                <option key={x.id} value={x.id}>{x.nome} · {x.frotista_nome}</option>
              ))}
            </select>
            <Botao className="w-full" variante="secundario">Entrar como proprietário</Botao>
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
