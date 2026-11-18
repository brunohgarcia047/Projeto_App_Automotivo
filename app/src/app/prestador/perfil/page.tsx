import { salvarPerfilAction } from "@/actions/prestador";
import { obterPrestador } from "@/lib/repo";
import { exigirDono } from "@/lib/sessao";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

// Perfil público do prestador: valor da hora (entra no cálculo do orçamento), descrição e especialidades.
export default async function PerfilPrestadorPage(props: PageProps<"/prestador/perfil">) {
  const s = await exigirDono();
  const sp = await props.searchParams;
  const p = obterPrestador(s.id)!;
  let esp: string[] = [];
  try { esp = JSON.parse(p.especialidades) as string[]; } catch { esp = []; }
  return (
    <>
      <Titulo sub="O que o cliente vê sobre você e o valor usado nos orçamentos">Perfil do prestador</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.salvo && <Aviso tipo="sucesso">Perfil salvo</Aviso>}
      <Cartao className="max-w-xl">
        <form action={salvarPerfilAction} className="space-y-3">
          <Campo rotulo="Valor da hora de mão de obra (R$)"><input name="valor_hora" type="number" step="1" min={0} defaultValue={p.valor_hora} className={classeInput} /></Campo>
          <Campo rotulo="Descrição"><textarea name="descricao" rows={3} defaultValue={p.descricao} className={classeInput} /></Campo>
          <Campo rotulo="Especialidades (separe por vírgula)"><input name="especialidades" defaultValue={esp.join(", ")} className={classeInput} /></Campo>
          <Botao>Salvar perfil</Botao>
        </form>
      </Cartao>
    </>
  );
}
