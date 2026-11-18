import { decidirCampanhaAction, revisarCategoriaPersonalizada } from "@/actions/admin";
import { estatisticasPrestador, listarCampanhasParaAprovar, listarCategoriasParaRevisao } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS, STATUS_CATEGORIA_LABEL, TIPO_CAMPANHA_LABEL, TIPO_PRECO_LABEL } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function AprovacoesPage(props: PageProps<"/admin/aprovacoes">) {
  const sp = await props.searchParams;
  const categorias = listarCategoriasParaRevisao();
  const campanhas = listarCampanhasParaAprovar();
  const minAvaliacoes = Number(obterConfig().min_avaliacoes_patrocinio);
  return (
    <>
      <Titulo>Aprovações</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Subtitulo>Patrocínio e promoções ({campanhas.filter((c) => c.status === "pendente").length} pendentes)</Subtitulo>
          {campanhas.length === 0 ? (
            <Vazio>Nenhuma campanha.</Vazio>
          ) : (
            <div className="space-y-3">
              {campanhas.map((c) => (
                <Cartao key={c.id}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">{TIPO_CAMPANHA_LABEL[c.tipo]}</div>
                      <div className="font-semibold">{c.titulo}</div>
                      <div className="text-xs text-texto-suave">{c.prestador.nome} · {CATEGORIAS[c.prestador.categoria]}{c.servico ? ` · ${c.servico.nome}` : ""}</div>
                      <div className="text-xs text-texto-suave">
                        {c.preco_promocional > 0 && `${moeda(c.preco_promocional)} (de ${moeda(c.preco_normal)}) · `}
                        {c.lote > 0 && `lote ${c.lote} · `}
                        {c.orcamento_diario > 0 && `${moeda(c.orcamento_diario)}/dia · `}
                        vendidos {c.vendidos}
                      </div>
                      {c.tipo !== "promocao" && (() => {
                        const s = estatisticasPrestador(c.prestador.id);
                        const ok = s.totalAvaliacoes >= minAvaliacoes;
                        return (
                          <div className="mt-1">
                            <Etiqueta cor={ok ? "green" : "red"}>
                              {ok ? "Atende aos critérios" : "Abaixo do mínimo"}: {s.totalAvaliacoes} de {minAvaliacoes} avaliações
                              {s.mediaAvaliacao !== null ? `, nota ${s.mediaAvaliacao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}` : ""}
                            </Etiqueta>
                          </div>
                        );
                      })()}
                    </div>
                    <Etiqueta cor={c.status === "aprovada" ? "green" : c.status === "pendente" ? "amber" : "zinc"}>{c.status}</Etiqueta>
                  </div>
                  <form action={decidirCampanhaAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="campanha_id" value={c.id} />
                    {c.status === "pendente" && <><Botao name="decisao" value="aprovada" variante="sucesso">Aprovar</Botao><Botao name="decisao" value="recusada" variante="secundario">Recusar</Botao></>}
                    {c.status === "aprovada" && <Botao name="decisao" value="encerrada" variante="secundario">Encerrar</Botao>}
                  </form>
                </Cartao>
              ))}
            </div>
          )}
        </div>

        <div>
          <Subtitulo>Categorias da aba Outros</Subtitulo>
          {categorias.length === 0 ? (
            <Vazio>Nenhuma categoria proposta.</Vazio>
          ) : (
            <div className="space-y-3">
              {categorias.map((c) => (
                <Cartao key={c.id}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold">{c.nome}</div>
                      <div className="text-xs text-texto-suave">{c.prestador.nome} ({CATEGORIAS[c.prestador.categoria]}) · {c.prestador.cidade}</div>
                      <p className="mt-1 text-sm text-texto">{c.descricao}</p>
                      <div className="mt-1 flex gap-1">
                        {c.atende_domicilio === 1 && <Etiqueta cor="green">domicílio</Etiqueta>}
                        {c.regulada === 1 && <Etiqueta cor={c.licenca_informada ? "blue" : "red"}>{c.licenca_informada ? "regulado · licença ok" : "regulado · SEM licença"}</Etiqueta>}
                      </div>
                      {c.servicos.length > 0 && (
                        <ul className="mt-1 text-xs text-texto-suave">
                          {c.servicos.map((sv) => <li key={sv.id}>{sv.nome} · {sv.tipo_preco === "orcamento" ? TIPO_PRECO_LABEL.orcamento : moeda(sv.preco)}</li>)}
                        </ul>
                      )}
                    </div>
                    <Etiqueta cor={c.status === "aprovado" ? "green" : c.status === "mais_dados" ? "red" : "amber"}>{STATUS_CATEGORIA_LABEL[c.status]}</Etiqueta>
                  </div>
                  <form action={revisarCategoriaPersonalizada} className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="categoria_id" value={c.id} />
                    <div className="min-w-48 flex-1"><Campo rotulo="Resposta ao prestador"><input name="resposta" className={classeInput} defaultValue={c.resposta_admin} /></Campo></div>
                    <Botao name="decisao" value="aprovado" variante="sucesso">Aprovar</Botao>
                    <Botao name="decisao" value="mais_dados" variante="secundario">Pedir mais dados</Botao>
                  </form>
                </Cartao>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
