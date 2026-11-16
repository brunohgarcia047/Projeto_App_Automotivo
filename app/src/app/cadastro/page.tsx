import Link from "next/link";
import { cadastrarCliente } from "@/actions/sessao";
import { obterConvite } from "@/lib/frota-locacao";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function CadastroPage(props: PageProps<"/cadastro">) {
  const { erro, indicacao, convite } = await props.searchParams;
  const inv = typeof convite === "string" ? obterConvite(convite) : undefined;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <Titulo>
        Criar conta de cliente
      </Titulo>
      {erro && <Aviso tipo="erro">{String(erro)}</Aviso>}
      {inv && <Aviso tipo="sucesso">Carro liberado para {inv.nome}</Aviso>}
      <Cartao>
        <form action={cadastrarCliente} className="space-y-4">
          <Campo rotulo="Nome">
            <input name="nome" required className={classeInput} placeholder="Seu nome" defaultValue={inv?.nome} />
          </Campo>
          <Campo rotulo="Telefone (WhatsApp)">
            <input name="telefone" required className={classeInput} placeholder="(48) 99999-0000" />
          </Campo>
          <Campo rotulo="CPF ou CNPJ">
            <input name="documento" required className={classeInput} placeholder="000.000.000-00" defaultValue={inv?.cpf} />
          </Campo>
          <Campo rotulo="Crie sua senha (mínimo 6 caracteres)">
            <input name="senha" type="password" required minLength={6} autoComplete="new-password" className={classeInput} />
          </Campo>
          <Campo rotulo="Repita a senha">
            <input name="confirma" type="password" required minLength={6} autoComplete="new-password" className={classeInput} />
          </Campo>
          <Campo rotulo="Convite da locadora (opcional)">
            <input name="convite" className={classeInput} defaultValue={typeof convite === "string" ? convite : ""} placeholder="BALCAO-..." />
          </Campo>
          <Campo rotulo="E-mail (opcional)">
            <input name="email" type="email" className={classeInput} placeholder="voce@exemplo.com" />
          </Campo>
          <Campo rotulo="Cidade">
            <input name="cidade" className={classeInput} placeholder="Florianópolis" defaultValue="Florianópolis" />
          </Campo>
          <Campo rotulo="Código de indicação (opcional)">
            <input name="codigo_indicacao" className={classeInput} placeholder="Ex.: ANA2026" defaultValue={typeof indicacao === "string" ? indicacao : ""} />
          </Campo>
          <Botao className="w-full">Criar conta</Botao>
        </form>
      </Cartao>
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="text-primaria hover:underline">Voltar</Link>
      </p>
    </main>
  );
}
