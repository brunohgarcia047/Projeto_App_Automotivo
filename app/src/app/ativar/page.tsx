import Link from "next/link";
import { ativarAcessoAction } from "@/actions/frota-pm";
import { obterPolicialPorConvite } from "@/lib/frota-pm";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

// Ativação do perfil PM pelo convite enviado pelo comando: o policial cria a senha.
export default async function AtivarPage(props: PageProps<"/ativar">) {
  const sp = await props.searchParams;
  const codigo = typeof sp.codigo === "string" ? sp.codigo : "";
  const p = codigo ? obterPolicialPorConvite(codigo) : undefined;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <Titulo sub="Convite enviado pelo comando. Ao aceitar, você passa a ver as viaturas liberadas pela PM dentro do seu perfil de cliente.">Ativar acesso (perfil PM)</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {p && p.senha_hash && <Aviso tipo="info">Este convite já foi usado. Entre pelo cartão Cliente, com CPF e senha.</Aviso>}
      <Cartao>
        <form action={ativarAcessoAction} className="space-y-3">
          <Campo rotulo="Código do convite"><input name="codigo" defaultValue={codigo} required className={classeInput} placeholder="PM-CONV-..." /></Campo>
          {p && <p className="text-sm text-texto">{p.nome} · registro {p.registro}</p>}
          <Campo rotulo="Seu CPF" ajuda="Depois de ativar, você entra pelo cartão Cliente com este CPF e a senha."><input name="cpf" required defaultValue={p?.cpf ?? ""} className={classeInput} /></Campo>
          <Campo rotulo="Crie sua senha (mínimo 6 caracteres)"><input name="senha" type="password" required minLength={6} className={classeInput} /></Campo>
          <Campo rotulo="Repita a senha"><input name="confirma" type="password" required minLength={6} className={classeInput} /></Campo>
          <Botao className="w-full">Ativar acesso</Botao>
        </form>
      </Cartao>
      <p className="mt-4 text-center text-sm"><Link href="/" className="text-primaria hover:underline">Voltar</Link></p>
    </main>
  );
}
