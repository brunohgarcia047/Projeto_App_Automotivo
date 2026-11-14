import { alternarUsuarioFrotaAction, criarUsuarioFrotaAction } from "@/actions/frota";
import { listarUsuariosFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { PERMISSOES, PAPEL_LABEL, type PapelFrota } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function UsuariosFrotaPage(props: PageProps<"/frota/usuarios">) {
  const ctx = await exigirFrota({ permissao: "gestao" });
  const sp = await props.searchParams;
  const usuarios = listarUsuariosFrota(ctx.frota.id);
  const novo = typeof sp.novo === "string" ? usuarios.find((u) => u.id === Number(sp.novo)) : undefined;
  return (
    <>
      <Titulo sub="O administrador cria os logins dos funcionários. Administrador vê tudo; mecânico vê só a fila, as manutenções, as lavações e os agendamentos, sem o financeiro. A estrutura aceita novos perfis no futuro.">
        Usuários da empresa
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {novo && <Aviso tipo="sucesso">Login criado para {novo.nome}. Ele entra pelo CNPJ da empresa com o nome e a senha definidos.</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Nome</th><th className="py-1">Perfil</th><th className="py-1">Vê financeiro</th><th className="py-1">Situação</th><th></th></tr></thead>
            <tbody className="divide-y divide-borda">
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="py-2">{u.nome}<div className="text-xs text-texto-suave">{u.cpf}</div></td>
                  <td className="py-2">{PAPEL_LABEL[u.papel]}</td>
                  <td className="py-2">{PERMISSOES[u.papel].financeiro ? "sim" : "não"}</td>
                  <td className="py-2"><Etiqueta cor={u.ativo ? "green" : "zinc"}>{u.ativo ? "ativo" : "inativo"}</Etiqueta></td>
                  <td className="py-2 text-right">
                    {u.id !== ctx.usuario.id && (
                      <form action={alternarUsuarioFrotaAction}><input type="hidden" name="usuario_id" value={u.id} /><button className="text-xs text-primaria hover:underline">{u.ativo ? "desativar" : "reativar"}</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
        <Cartao>
          <Subtitulo>Criar login</Subtitulo>
          <form action={criarUsuarioFrotaAction} className="space-y-2">
            <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="CPF"><input name="cpf" className={classeInput} /></Campo>
            <Campo rotulo="Senha (mínimo 6 caracteres)"><input name="senha" type="password" required minLength={6} autoComplete="new-password" className={classeInput} /></Campo>
            <Campo rotulo="Perfil">
              <select name="papel" className={classeInput}>{(["admin", "mecanico"] as PapelFrota[]).map((p) => <option key={p} value={p}>{PAPEL_LABEL[p]}</option>)}</select>
            </Campo>
            <Botao className="w-full">Criar login</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
