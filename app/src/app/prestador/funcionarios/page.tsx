import { cadastrarFuncionario, salvarPermissoes } from "@/actions/prestador";
import { listarFuncionarios, produtividadeFuncionarios } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function FuncionariosPage(props: PageProps<"/prestador/funcionarios">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const funcionarios = listarFuncionarios(s.id);
  const prod = produtividadeFuncionarios(s.id);
  const novo = typeof sp.novo === "string" ? funcionarios.find((f) => f.id === Number(sp.novo)) : undefined;

  return (
    <>
      <Titulo sub="Cada oficina é uma conta com vários usuários; o dono define as permissões. O funcionário entra pelo QR code e vê só as OS encaminhadas a ele.">
        Funcionários
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {novo && (
        <Aviso tipo="sucesso">
          {novo.nome} cadastrado. Código do convite: <span className="font-mono font-bold">{novo.codigo_convite}</span>. Na versão final, isso vira um QR code: o funcionário escaneia, baixa o app e cai no cadastro da oficina.
        </Aviso>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {funcionarios.length === 0 ? (
            <Vazio>Nenhum funcionário cadastrado.</Vazio>
          ) : (
            funcionarios.map((f) => {
              const p = prod.find((x) => x.funcionario.id === f.id);
              return (
                <Cartao key={f.id}>
                  <form action={salvarPermissoes} className="grid gap-3 sm:grid-cols-2">
                    <input type="hidden" name="funcionario_id" value={f.id} />
                    <div className="sm:col-span-2 flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primaria text-lg font-bold text-primaria-texto">{f.nome[0]}</span>
                        <div>
                          <div className="font-semibold">{f.nome}</div>
                          <div className="text-xs text-texto-suave">{f.cpf} · {f.celular} · convite {f.codigo_convite}</div>
                        </div>
                      </div>
                      <Etiqueta cor={f.ativo ? "green" : "zinc"}>{f.ativo ? "ativo" : "inativo"}</Etiqueta>
                    </div>
                    <Campo rotulo="Função"><input name="funcao" defaultValue={f.funcao} className={classeInput} /></Campo>
                    <div className="space-y-1 text-sm">
                      <label className="flex items-center gap-2"><input type="checkbox" name="ativo" defaultChecked={f.ativo === 1} className="h-4 w-4" /> Ativo</label>
                      <label className="flex items-center gap-2"><input type="checkbox" name="pode_aprovar_retificacao" defaultChecked={f.pode_aprovar_retificacao === 1} className="h-4 w-4" /> Pode retificar OS (mecânico-chefe)</label>
                      <label className="flex items-center gap-2"><input type="checkbox" name="pode_vistoriar" defaultChecked={f.pode_vistoriar === 1} className="h-4 w-4" /> Pode fazer vistorias</label>
                      <label className="flex items-center gap-2"><input type="checkbox" name="pode_financeiro" defaultChecked={f.pode_financeiro === 1} className="h-4 w-4" /> Vê o financeiro</label>
                    </div>
                    {p && (
                      <div className="sm:col-span-2 grid grid-cols-3 gap-2 rounded-lg bg-superficie-2 p-2 text-center text-xs">
                        <div><div className="text-texto-suave">OS atendidas</div><div className="font-bold">{p.os}</div></div>
                        <div><div className="text-texto-suave">Horas cronometradas</div><div className="font-bold">{p.horasCronometradas} h</div></div>
                        <div><div className="text-texto-suave">Horas padrão</div><div className="font-bold">{p.horasPadrao} h {p.horasCronometradas > 0 && p.horasPadrao > 0 ? `(${Math.round((p.horasPadrao / p.horasCronometradas) * 100)}% eficiência)` : ""}</div></div>
                      </div>
                    )}
                    <div className="sm:col-span-2"><Botao variante="secundario">Salvar permissões</Botao></div>
                  </form>
                </Cartao>
              );
            })
          )}
          <p className="text-xs text-texto-suave">Ponto e folha com comissão opcional entram na próxima versão.</p>
        </div>

        <Cartao>
          <Subtitulo>Cadastrar funcionário</Subtitulo>
          <form action={cadastrarFuncionario} className="space-y-3">
            <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="CPF"><input name="cpf" className={classeInput} /></Campo>
            <Campo rotulo="Celular"><input name="celular" className={classeInput} /></Campo>
            <Campo rotulo="Função"><input name="funcao" className={classeInput} placeholder="Mecânico, auxiliar, atendente..." /></Campo>
            <Campo rotulo="Senha de acesso (mínimo 6 caracteres)" ajuda="Ele entra pelo CNPJ da empresa, escolhendo Funcionário, com o nome e esta senha."><input name="senha" type="password" required minLength={6} autoComplete="new-password" className={classeInput} /></Campo>
            <div className="space-y-1 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="pode_aprovar_retificacao" className="h-4 w-4" /> Pode retificar OS</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="pode_vistoriar" defaultChecked className="h-4 w-4" /> Pode fazer vistorias</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="pode_financeiro" className="h-4 w-4" /> Vê o financeiro</label>
            </div>
            <Botao className="w-full">Gerar convite (QR code)</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
