import { revisarCategoriaPersonalizada } from "@/actions/admin";
import { listarCategoriasParaRevisao } from "@/lib/repo";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS, STATUS_CATEGORIA_LABEL, TIPO_PRECO_LABEL } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function RevisaoPage(props: PageProps<"/admin/revisao">) {
  const sp = await props.searchParams;
  const categorias = listarCategoriasParaRevisao();
  return (
    <>
      <Titulo sub="Fila de revisão da aba Outros. Aprovar, pedir mais dados ou juntar a uma categoria existente. Serviços regulados exigem licença antes da aprovação.">
        Revisão de categorias propostas
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {categorias.length === 0 ? (
        <Vazio>Nenhuma categoria proposta.</Vazio>
      ) : (
        <div className="space-y-4">
          {categorias.map((c) => (
            <Cartao key={c.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-semibold">{c.nome}</div>
                  <div className="text-xs text-zinc-500">
                    {c.prestador.nome} ({CATEGORIAS[c.prestador.categoria]}) · {c.prestador.cidade}
                  </div>
                  <p className="mt-1 text-sm text-zinc-700">{c.descricao}</p>
                  <div className="mt-1 flex gap-1">
                    {c.atende_domicilio === 1 && <Etiqueta cor="green">domicílio</Etiqueta>}
                    {c.regulada === 1 && <Etiqueta cor={c.licenca_informada ? "blue" : "red"}>{c.licenca_informada ? "regulado · licença ok" : "regulado · SEM licença"}</Etiqueta>}
                  </div>
                  {c.servicos.length > 0 && (
                    <ul className="mt-2 text-xs text-zinc-600">
                      {c.servicos.map((sv) => (
                        <li key={sv.id}>{sv.nome} · {sv.tipo_preco === "orcamento" ? TIPO_PRECO_LABEL.orcamento : moeda(sv.preco)}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <Etiqueta cor={c.status === "aprovado" ? "green" : c.status === "mais_dados" ? "red" : "amber"}>
                  {STATUS_CATEGORIA_LABEL[c.status]}
                </Etiqueta>
              </div>
              <form action={revisarCategoriaPersonalizada} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="categoria_id" value={c.id} />
                <div className="min-w-64 flex-1">
                  <Campo rotulo="Resposta ao prestador">
                    <input name="resposta" className={classeInput} defaultValue={c.resposta_admin} placeholder="Ex.: juntar à categoria Socorro mecânico" />
                  </Campo>
                </div>
                <Botao name="decisao" value="aprovado" variante="sucesso">Aprovar</Botao>
                <Botao name="decisao" value="mais_dados" variante="secundario">Pedir mais dados</Botao>
              </form>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
