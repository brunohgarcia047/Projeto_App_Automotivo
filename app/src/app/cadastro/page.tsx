import Link from "next/link";
import { cadastrarCliente } from "@/actions/sessao";
import { obterConvite } from "@/lib/frota-locacao";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function CadastroPage(props: PageProps<"/cadastro">) {
  const { erro, indicacao, convite } = await props.searchParams;
  const inv = typeof convite === "string" ? obterConvite(convite) : undefined;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <Titulo sub="Cadastro enxuto: só o essencial. Outros dados são pedidos quando forem necessários.">
        Criar conta de cliente
      </Titulo>
      {erro && <Aviso tipo="erro">{String(erro)}</Aviso>}
      {inv && <Aviso tipo="sucesso">Convite da locadora: o carro já está liberado para {inv.nome}. Crie a conta para continuar.</Aviso>}
      <Cartao>
        <form action={cadastrarCliente} className="space-y-4">
          <Campo rotulo="Nome">
            <input name="nome" required className={classeInput} placeholder="Seu nome" defaultValue={inv?.nome} />
          </Campo>
          <Campo rotulo="Telefone (WhatsApp)">
            <input name="telefone" required className={classeInput} placeholder="(48) 99999-0000" />
          </Campo>
          <Campo rotulo="CPF ou CNPJ" ajuda="É o seu login. CNPJ identifica garagem ou frota.">
            <input name="documento" required className={classeInput} placeholder="000.000.000-00" defaultValue={inv?.cpf} />
          </Campo>
          <Campo rotulo="Crie sua senha (mínimo 6 caracteres)">
            <input name="senha" type="password" required minLength={6} autoComplete="new-password" className={classeInput} />
          </Campo>
          <Campo rotulo="Repita a senha">
            <input name="confirma" type="password" required minLength={6} autoComplete="new-password" className={classeInput} />
          </Campo>
          <Campo rotulo="Convite da locadora (opcional)" ajuda="Link ou QR code que a locadora gerou para você.">
            <input name="convite" className={classeInput} defaultValue={typeof convite === "string" ? convite : ""} placeholder="BALCAO-..." />
          </Campo>
          <Campo rotulo="E-mail (opcional)">
            <input name="email" type="email" className={classeInput} placeholder="voce@exemplo.com" />
          </Campo>
          <Campo rotulo="Cidade" ajuda="Usada para calcular a proximidade dos prestadores.">
            <input name="cidade" className={classeInput} placeholder="Florianópolis" defaultValue="Florianópolis" />
          </Campo>
          <Campo rotulo="Código de indicação (opcional)" ajuda="Indique um amigo: quem indica ganha desconto em serviço.">
            <input name="codigo_indicacao" className={classeInput} placeholder="Ex.: ANA2026" defaultValue={typeof indicacao === "string" ? indicacao : ""} />
          </Campo>
          <Botao className="w-full">Criar conta e cadastrar meu veículo</Botao>
        </form>
      </Cartao>
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="text-primaria hover:underline">Voltar</Link>
      </p>
    </main>
  );
}
