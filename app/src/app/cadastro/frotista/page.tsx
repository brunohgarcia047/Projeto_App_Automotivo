import Link from "next/link";
import { cadastrarFrotistaAction } from "@/actions/sessao";
import { TIPO_FROTISTA_LABEL } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function CadastroFrotistaPage(props: PageProps<"/cadastro/frotista">) {
  const { erro } = await props.searchParams;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <Titulo sub="Locadora, órgão público (como a Polícia Militar) ou empresa com frota. Depois você cria os logins dos funcionários e mecânicos.">Cadastro de frotista</Titulo>
      {erro && <Aviso tipo="erro">{String(erro)}</Aviso>}
      <Cartao>
        <form action={cadastrarFrotistaAction} className="space-y-4">
          <Campo rotulo="Nome da empresa ou órgão"><input name="nome" required className={classeInput} /></Campo>
          <Campo rotulo="CNPJ" ajuda="É o login da empresa."><input name="cnpj" required inputMode="numeric" className={classeInput} placeholder="00.000.000/0000-00" /></Campo>
          <Campo rotulo="Tipo">
            <select name="tipo" className={classeInput} defaultValue="locadora">
              {Object.entries(TIPO_FROTISTA_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Cidade"><input name="cidade" className={classeInput} defaultValue="Florianópolis" /></Campo>
          <Campo rotulo="Nome do administrador" ajuda="Você entra com este nome e a senha abaixo."><input name="admin_nome" required className={classeInput} /></Campo>
          <Campo rotulo="Crie a senha (mínimo 6 caracteres)"><input name="senha" type="password" required minLength={6} autoComplete="new-password" className={classeInput} /></Campo>
          <Campo rotulo="Repita a senha"><input name="confirma" type="password" required minLength={6} autoComplete="new-password" className={classeInput} /></Campo>
          <Botao className="w-full">Cadastrar e entrar</Botao>
        </form>
      </Cartao>
      <p className="mt-4 text-center text-sm"><Link href="/" className="text-primaria hover:underline">Voltar</Link></p>
    </main>
  );
}
