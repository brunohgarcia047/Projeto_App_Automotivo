import { alternarPolicialAction, importarPoliciaisAction } from "@/actions/frota-pm";
import { listarPoliciais } from "@/lib/frota-pm";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";
import { Tabela } from "@/components/Tabela";

export default async function PoliciaisPage(props: PageProps<"/frota/policiais">) {
  const ctx = await exigirFrota({ modulo: "turno" });
  const sp = await props.searchParams;
  const pode = ctx.usuario.papel === "comando" || ctx.perm.gestao;
  const lista = listarPoliciais(ctx.frota.id);
  const ignorados = typeof sp.ignorados === "string" && sp.ignorados ? sp.ignorados.split(" | ") : [];
  return (
    <>
      <Titulo>
        Policiais
      </Titulo>
      {sp.criados && <Aviso tipo="sucesso">{String(sp.criados)} policial(is) cadastrado(s). Envie o convite de ativação a cada um.</Aviso>}
      {ignorados.length > 0 && <Aviso tipo="info">Ignorados: {ignorados.join("; ")}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="lg:col-span-2">
          <Tabela colunas={["Nome", "Registro", "CPF", "Acesso PM", ""]}>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td className="py-2">{p.nome}</td>
                  <td className="py-2">{p.registro}</td>
                  <td className="py-2 text-xs">{p.cpf}</td>
                  <td className="py-2">
                    {!p.ativo ? <Etiqueta cor="zinc">perfil PM desativado</Etiqueta> : p.senha_hash ? <Etiqueta cor="green">ativo desde {dataHoraBr(p.ativado_em).slice(0, 10)}</Etiqueta> : <><Etiqueta cor="amber">aguardando ativação</Etiqueta><div className="font-mono text-xs">convite {p.convite}</div></>}
                  </td>
                  <td className="py-2 text-right">{pode && <form action={alternarPolicialAction}><input type="hidden" name="policial_id" value={p.id} /><button className="text-xs text-primaria hover:underline">{p.ativo ? "Desativar" : "Reativar"}</button></form>}</td>
                </tr>
              ))}
            </Tabela>
        </Cartao>
        {pode && (
          <Cartao>
            <Subtitulo>Importar planilha</Subtitulo>
            <form action={importarPoliciaisAction} className="space-y-2">
              <Campo rotulo="Uma linha por policial: nome;registro;CPF"><textarea name="planilha" rows={8} required className={`${classeInput} font-mono text-xs`} placeholder={"Sd. Fulano de Tal;PM-50001-1;111.111.111-11\nCb. Beltrana;PM-50002-2;222.222.222-22"} /></Campo>
              <Botao className="w-full">Importar</Botao>
            </form>
          </Cartao>
        )}
      </div>
    </>
  );
}
