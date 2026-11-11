import { adicionarServicoOutros, complementarCategoria, proporCategoria } from "@/actions/prestador";
import { listarCategoriasDoPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { STATUS_CATEGORIA_LABEL, TIPO_PRECO_LABEL, type TipoPreco } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function OutrosPrestadorPage(props: PageProps<"/prestador/outros">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const categorias = listarCategoriasDoPrestador(s.id);

  return (
    <>
      <Titulo sub="Cadastro flexível para nichos (engate e rack, GNV, lava-rápido móvel...). Toda categoria nova passa pelo administrador antes de aparecer ao cliente. Prazo sugerido: dois dias úteis.">
        Outros serviços (categorias novas)
      </Titulo>
      {sp.criada && <Aviso tipo="sucesso">Categoria enviada para revisão. Enquanto isso, cadastre os serviços dela.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {categorias.length === 0 ? (
            <Vazio>Você ainda não propôs nenhuma categoria.</Vazio>
          ) : (
            categorias.map((c) => (
              <Cartao key={c.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-lg font-semibold">{c.nome}</div>
                    <p className="text-sm text-zinc-700">{c.descricao}</p>
                  </div>
                  <Etiqueta cor={c.status === "aprovado" ? "green" : c.status === "mais_dados" ? "red" : "amber"}>
                    {STATUS_CATEGORIA_LABEL[c.status]}
                  </Etiqueta>
                </div>
                {c.resposta_admin && (
                  <p className="mt-2 rounded bg-zinc-50 p-2 text-xs text-zinc-700">Administrador: {c.resposta_admin}</p>
                )}
                {c.regulada === 1 && !c.licenca_informada && (
                  <p className="mt-1 text-xs text-amber-700">Serviço regulado: envie o comprovante de licença para ser aprovado.</p>
                )}
                {c.status === "mais_dados" && (
                  <form action={complementarCategoria} className="mt-3 space-y-2 rounded-lg border border-zinc-200 p-3">
                    <input type="hidden" name="categoria_id" value={c.id} />
                    <Campo rotulo="Complementar descrição">
                      <textarea name="descricao" rows={2} defaultValue={c.descricao} className={classeInput} />
                    </Campo>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="licenca" defaultChecked={c.licenca_informada === 1} className="h-4 w-4" />
                      Comprovante de licença anexado
                    </label>
                    <Botao variante="secundario">Reenviar para análise</Botao>
                  </form>
                )}
                <div className="mt-3">
                  <Subtitulo>Serviços ({c.servicos.length})</Subtitulo>
                  {c.servicos.length > 0 && (
                    <ul className="mb-3 divide-y divide-zinc-100 text-sm">
                      {c.servicos.map((sv) => (
                        <li key={sv.id} className="flex justify-between py-1">
                          <span>{sv.nome} <span className="text-xs text-zinc-500">· {sv.tempo_medio_h} h · {sv.area_atendimento}</span></span>
                          <span>{sv.tipo_preco === "orcamento" ? TIPO_PRECO_LABEL.orcamento : `${moeda(sv.preco)}${sv.tipo_preco === "hora" ? "/h" : ""}`}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <form action={adicionarServicoOutros} className="grid gap-2 sm:grid-cols-2">
                    <input type="hidden" name="categoria_id" value={c.id} />
                    <Campo rotulo="Nome do serviço"><input name="nome" required className={classeInput} /></Campo>
                    <Campo rotulo="Tipo de preço">
                      <select name="tipo_preco" className={classeInput}>
                        {(Object.keys(TIPO_PRECO_LABEL) as TipoPreco[]).map((t) => (
                          <option key={t} value={t}>{TIPO_PRECO_LABEL[t]}</option>
                        ))}
                      </select>
                    </Campo>
                    <Campo rotulo="Preço (R$)"><input name="preco" type="number" min={0} step="10" className={classeInput} /></Campo>
                    <Campo rotulo="Tempo médio (h)"><input name="tempo_medio_h" type="number" min={0.5} step="0.5" defaultValue={1} className={classeInput} /></Campo>
                    <Campo rotulo="O que está incluído"><input name="incluido" className={classeInput} /></Campo>
                    <Campo rotulo="Área de atendimento"><input name="area_atendimento" className={classeInput} placeholder="Grande Florianópolis" /></Campo>
                    <Campo rotulo="Garantia"><input name="garantia" className={classeInput} placeholder="90 dias" /></Campo>
                    <div className="flex items-end"><Botao variante="secundario" className="w-full">Adicionar serviço</Botao></div>
                  </form>
                </div>
              </Cartao>
            ))
          )}
        </div>

        <Cartao>
          <Subtitulo>Propor nova categoria</Subtitulo>
          <form action={proporCategoria} className="space-y-3">
            <Campo rotulo="Nome da categoria">
              <input name="nome" required className={classeInput} placeholder="Ex.: Engate e rack" />
            </Campo>
            <Campo rotulo="Descrição">
              <textarea name="descricao" rows={3} className={classeInput} placeholder="O que você faz, para quais veículos" />
            </Campo>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="domicilio" className="h-4 w-4" /> Atende a domicílio
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="regulada" className="h-4 w-4" /> Serviço regulado (GNV, alarme, rastreador...)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="licenca" className="h-4 w-4" /> Comprovante de licença anexado
            </label>
            <Botao className="w-full">Enviar para análise</Botao>
            <p className="text-xs text-zinc-500">
              Na versão final, a IA propõe campos extras conforme o tipo e compara com as categorias existentes para evitar
              duplicatas. Aqui, a checagem de duplicata é por nome.
            </p>
          </form>
        </Cartao>
      </div>
    </>
  );
}
