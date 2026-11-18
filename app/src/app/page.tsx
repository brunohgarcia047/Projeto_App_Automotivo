import Link from "next/link";
import { redirect } from "next/navigation";
import { entrarComoAdmin, loginClienteAction, loginFrotaAction, loginPrestadorAction } from "@/actions/sessao";
import { obterConfig } from "@/lib/db";
import { obterSessao } from "@/lib/sessao";
import { Cartao, Botao, Logo } from "@/components/ui";
import { LoginCartao } from "@/components/LoginCartao";

// Perfis de teste (provisório): aparecem como lista ao clicar no campo de login. Ver atalhos em lib/acesso.ts.
const ATALHOS_CLIENTE = [
  { valor: "cliente", rotulo: "Ana Souza (cliente)" },
  { valor: "premium", rotulo: "Carlos Lima (Premium)" },
  { valor: "garagem", rotulo: "Garagem Ilha Motors" },
  { valor: "locador", rotulo: "Rafael Dias (alugou um carro)" },
  { valor: "locatario", rotulo: "João Pereira (dono dos carros, faturamento)" },
  { valor: "policial", rotulo: "Sd. Marcos (policial, viaturas)" },
  { valor: "novo", rotulo: "Marina Costa (pedido de aluguel)" },
];
const ATALHOS_PRESTADOR = [
  { valor: "prestador", rotulo: "AutoCenter Trindade (Admin Roberta / Func. Marcelo)" },
  { valor: "oficina", rotulo: "Oficina do Zé (Admin / Func. Marcos)" },
];
const ATALHOS_FROTA = [
  { valor: "locadora", rotulo: "Car Locações (Admin Luciana / Func. Beto)" },
  { valor: "pm", rotulo: "1º BPM Polícia Militar (Cap. Almeida / Sd. Paulo)" },
  { valor: "empresa", rotulo: "Rota Sul Transportes (Marta / Joel)" },
];

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const sessao = await obterSessao();
  if (sessao?.perfil === "cliente") redirect("/cliente");
  if (sessao?.perfil === "prestador") redirect("/prestador");
  if (sessao?.perfil === "admin") redirect("/admin");
  if (sessao?.perfil === "frota") redirect("/frota");

  const cfg = obterConfig();
  const erro = (k: string) => (typeof sp[k] === "string" ? String(sp[k]) : undefined);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <section className="relative mb-10 overflow-hidden rounded-3xl bg-[#0b0d12] px-8 py-14 text-white shadow-[0_10px_40px_rgba(17,19,24,0.25)] sm:px-14 sm:py-20">
        <div aria-hidden className="absolute -right-24 -top-24 h-[140%] w-1/2 -skew-x-12 bg-gradient-to-b from-primaria to-primaria-escura opacity-90" />
        <div aria-hidden className="absolute -right-6 -top-24 h-[140%] w-1/3 -skew-x-12 bg-[#0b0d12]/70" />
        <div className="relative max-w-xl">
          <div className="[&_.logo-racing]:text-white"><Logo nome={cfg.nome_app} tamanho="lg" /></div>
          <h1 className="mt-8 text-3xl font-extrabold leading-tight sm:text-5xl">{cfg.slogan}</h1>
        </div>
      </section>

      {process.env.NODE_ENV !== "production" && (
        <p className="mb-6 text-center text-sm"><Link href="/perfis-teste" className="rounded-lg border border-primaria px-4 py-2 font-semibold text-primaria hover:bg-primaria/10">Ver todos os perfis de teste (um clique para entrar)</Link></p>
      )}

      {sp.ativado && (
        <p className="mx-auto mb-6 max-w-xl rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-sm text-emerald-700">
          Acesso ativado
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Cartao>
          <h2 className="mb-1 text-lg font-bold">Cliente</h2>
          <p className="mb-4 text-sm text-texto-suave">Faça seu login com CPF e senha. É novo por aqui? Cadastre-se já!</p>
          <LoginCartao modo="cliente" acao={loginClienteAction} rotulo="Entrar como cliente" estilo="primario" erro={erro("erro_cliente")} atalhos={ATALHOS_CLIENTE} />
          <Link href="/cadastro" className="mt-3 block text-center text-sm text-primaria hover:underline">
            Sou novo, quero me cadastrar
          </Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-bold">Prestador de serviço</h2>
          <p className="mb-4 text-sm text-texto-suave">Faça seu login com CNPJ e senha. É novo por aqui? Cadastre-se já!</p>
          <LoginCartao modo="empresa" acao={loginPrestadorAction} rotulo="Entrar como prestador" estilo="sucesso" erro={erro("erro_prestador")} chaveCnpj="cnpj_prestador" atalhos={ATALHOS_PRESTADOR} />
          <Link href="/cadastro/prestador" className="mt-3 block text-center text-sm text-primaria hover:underline">
            Sou novo, quero me cadastrar
          </Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 text-lg font-bold">Frotista</h2>
          <p className="mb-4 text-sm text-texto-suave">Faça seu login com CNPJ e senha. É novo por aqui? Cadastre-se já!</p>
          <LoginCartao modo="empresa" acao={loginFrotaAction} rotulo="Entrar como Frotista" estilo="azul" erro={erro("erro_frota")} chaveCnpj="cnpj_frota" atalhos={ATALHOS_FROTA} />
          <Link href="/cadastro/frotista" className="mt-3 block text-center text-sm text-primaria hover:underline">
            Sou novo, quero me cadastrar
          </Link>
        </Cartao>

        <Cartao>
          <h2 className="mb-4 text-lg font-bold">Administrador</h2>
          <form action={entrarComoAdmin}>
            <Botao className="w-full" variante="secundario">Entrar como admin</Botao>
          </form>
        </Cartao>
      </div>
    </main>
  );
}
