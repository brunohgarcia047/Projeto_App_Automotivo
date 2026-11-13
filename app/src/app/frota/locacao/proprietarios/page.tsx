import { criarProprietarioAction } from "@/actions/locacao";
import { carrosDoProprietario, extratoProprietario, listarProprietarios } from "@/lib/frota-locacao";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, moeda } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function ProprietariosPage(props: PageProps<"/frota/locacao/proprietarios">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const lista = listarProprietarios(ctx.frota.id);
  return (
    <>
      <Titulo sub="Cada proprietário cria uma conta no app e vê apenas os seus carros e o extrato. Sem localização, sem dados dos motoristas e sem dados da operação.">Proprietários</Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/proprietarios" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {lista.map((p) => {
            const ext = extratoProprietario(p.id, 1)[0];
            return (
              <Cartao key={p.id}>
                <div className="flex justify-between"><div><div className="font-semibold">{p.nome}</div><div className="text-xs text-texto-suave">CPF {p.cpf} · {p.telefone}</div></div><Etiqueta>{carrosDoProprietario(p.id).length} carro(s)</Etiqueta></div>
                {ext && <div className="mt-2 text-sm">Semana de {dataBr(ext.semana)}: líquido <span className="font-bold text-primaria">{moeda(ext.total)}</span></div>}
              </Cartao>
            );
          })}
        </div>
        <Cartao>
          <Subtitulo>Novo proprietário</Subtitulo>
          <form action={criarProprietarioAction} className="space-y-2">
            <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="CPF"><input name="cpf" required className={classeInput} /></Campo>
            <Campo rotulo="Telefone"><input name="telefone" className={classeInput} /></Campo>
            <Botao className="w-full">Cadastrar</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
