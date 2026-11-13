import { alternarPolicialAction, importarPoliciaisAction } from "@/actions/frota-pm";
import { listarPoliciais } from "@/lib/frota-pm";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function PoliciaisPage(props: PageProps<"/frota/policiais">) {
  const ctx = await exigirFrota({ modulo: "turno" });
  const sp = await props.searchParams;
  const pode = ctx.usuario.papel === "comando" || ctx.perm.gestao;
  const lista = listarPoliciais(ctx.frota.id);
  const ignorados = typeof sp.ignorados === "string" && sp.ignorados ? sp.ignorados.split(" | ") : [];
  return (
    <>
      <Titulo sub="O comando cadastra os policiais por planilha (importação em lote). Cada policial recebe um convite para ativar o acesso e criar a senha. Guarda só o necessário: nome, registro e CPF. Cada policial tem 2 perfis separados: pessoal e PM; ao sair da corporação, o comando desativa só o perfil PM.">
        Policiais
      </Titulo>
      {sp.criados && <Aviso tipo="sucesso">{String(sp.criados)} policial(is) cadastrado(s). Envie o convite de ativação a cada um.</Aviso>}
      {ignorados.length > 0 && <Aviso tipo="info">Ignorados: {ignorados.join("; ")}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Nome</th><th className="py-1">Registro</th><th className="py-1">CPF</th><th className="py-1">Acesso PM</th><th></th></tr></thead>
            <tbody className="divide-y divide-borda">
              {lista.map((p) => (
                <tr key={p.id}>
                  <td className="py-2">{p.nome}</td>
                  <td className="py-2">{p.registro}</td>
                  <td className="py-2 text-xs">{p.cpf}</td>
                  <td className="py-2">
                    {!p.ativo ? <Etiqueta cor="zinc">perfil PM desativado</Etiqueta> : p.senha_hash ? <Etiqueta cor="green">ativo desde {dataHoraBr(p.ativado_em).slice(0, 10)}</Etiqueta> : <><Etiqueta cor="amber">aguardando ativação</Etiqueta><div className="font-mono text-xs">convite {p.convite}</div></>}
                  </td>
                  <td className="py-2 text-right">{pode && <form action={alternarPolicialAction}><input type="hidden" name="policial_id" value={p.id} /><button className="text-xs text-primaria hover:underline">{p.ativo ? "desativar PM" : "reativar PM"}</button></form>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
        {pode && (
          <Cartao>
            <Subtitulo>Importar planilha</Subtitulo>
            <form action={importarPoliciaisAction} className="space-y-2">
              <Campo rotulo="Uma linha por policial: nome;registro;CPF" ajuda="Cole as linhas da planilha. Registro repetido é ignorado."><textarea name="planilha" rows={8} required className={`${classeInput} font-mono text-xs`} placeholder={"Sd. Fulano de Tal;PM-50001-1;111.111.111-11\nCb. Beltrana;PM-50002-2;222.222.222-22"} /></Campo>
              <Botao className="w-full">Importar e gerar convites</Botao>
            </form>
          </Cartao>
        )}
      </div>
    </>
  );
}
