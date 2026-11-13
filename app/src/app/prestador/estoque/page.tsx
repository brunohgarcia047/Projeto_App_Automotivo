import { adicionarItemEstoque, fecharInventario, movimentarItemEstoque } from "@/actions/prestador";
import { listarEstoque, listarMovimentos, listarPecas } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { LINHAS_PECA, type LinhaPeca } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function EstoquePage(props: PageProps<"/prestador/estoque">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const busca = typeof sp.q === "string" ? sp.q : "";
  const itens = listarEstoque(s.id, busca);
  const movimentos = listarMovimentos(s.id);
  const baixos = itens.filter((i) => i.quantidade <= i.minimo);
  const familias = [...new Set(listarPecas().map((p) => p.familia))];
  const promocoesAutopeca = listarPecas().filter((p) => baixos.some((b) => b.familia === p.familia)).slice(0, 4);

  return (
    <>
      <Titulo sub="Entrada automática das peças compradas pelo app (com nota), saída automática ao usar na OS, alerta de mínimo e inventário.">
        Estoque e inventário
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.inventario && <Aviso tipo="sucesso">Inventário fechado. Diferenças viraram ajustes no histórico.</Aviso>}
      {baixos.length > 0 && (
        <Aviso tipo="info">
          {baixos.length} item(ns) no estoque mínimo: {baixos.map((b) => b.nome).join(", ")}.
          {promocoesAutopeca.length > 0 && <> Na autopeça parceira: {promocoesAutopeca.map((p) => `${p.familia} ${p.marca} ${moeda(p.preco)}`).join(" · ")}. <a href="/prestador/compras" className="underline">Comprar</a>.</>}
        </Aviso>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <form className="mb-3 flex gap-2">
              <input name="q" defaultValue={busca} className={classeInput} placeholder="Buscar por nome, código ou marca" />
              <Botao variante="secundario">Filtrar</Botao>
            </form>
            {itens.length === 0 ? (
              <Vazio>Nenhum item.</Vazio>
            ) : (
              <form action={fecharInventario}>
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-texto-suave">
                    <tr><th className="py-1">Item</th><th className="py-1">Linha</th><th className="py-1 text-right">Qtd</th><th className="py-1 text-right">Custo</th><th className="py-1 text-right">Venda</th><th className="py-1 text-right">Contagem</th></tr>
                  </thead>
                  <tbody className="divide-y divide-borda">
                    {itens.map((i) => (
                      <tr key={i.id} className={i.quantidade <= i.minimo ? "bg-red-500/10" : ""}>
                        <td className="py-2"><div>{i.nome}</div><div className="text-xs text-texto-suave">{i.codigo} · {i.marca}</div></td>
                        <td className="py-2 text-xs">{i.linha ? LINHAS_PECA[i.linha].nome : "-"}</td>
                        <td className="py-2 text-right">{i.quantidade} {i.unidade}{i.quantidade <= i.minimo && <Etiqueta cor="red">mín {i.minimo}</Etiqueta>}</td>
                        <td className="py-2 text-right">{moeda(i.custo)}</td>
                        <td className="py-2 text-right">{moeda(i.preco_venda)}</td>
                        <td className="py-2 text-right"><input name={`contagem_${i.id}`} type="number" step="0.5" min={0} className="w-20 rounded border border-borda bg-superficie-2 px-2 py-1 text-right text-xs" placeholder={String(i.quantidade)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-xs text-texto-suave">Inventário: preencha a contagem física; o sistema mostra e registra as diferenças.</p>
                  <Botao variante="secundario">Fechar inventário</Botao>
                </div>
              </form>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Movimentar</Subtitulo>
            <form action={movimentarItemEstoque} className="grid gap-2 sm:grid-cols-4">
              <Campo rotulo="Item">
                <select name="item_id" className={classeInput}>
                  {itens.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Tipo">
                <select name="tipo" className={classeInput}>
                  <option value="entrada">Entrada</option>
                  <option value="saida">Saída</option>
                  <option value="ajuste">Ajuste (define a quantidade)</option>
                </select>
              </Campo>
              <Campo rotulo="Quantidade"><input name="quantidade" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
              <div className="flex items-end"><Botao variante="secundario" className="w-full">Registrar</Botao></div>
              <div className="sm:col-span-4"><Campo rotulo="Motivo"><input name="motivo" className={classeInput} placeholder="Ex.: compra no balcão, perda, uso interno" /></Campo></div>
            </form>
          </Cartao>

          <Cartao>
            <Subtitulo>Últimos movimentos</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {movimentos.map((m) => (
                <li key={m.id} className="flex justify-between py-1">
                  <span><Etiqueta cor={m.tipo === "entrada" ? "green" : m.tipo === "saida" ? "red" : "amber"}>{m.tipo}</Etiqueta> {m.item_nome} · {m.quantidade}{m.os_id ? ` · OS #${m.os_id}` : ""} <span className="text-xs text-texto-suave">{m.motivo}</span></span>
                  <span className="text-xs text-texto-suave">{dataHoraBr(m.data)}</span>
                </li>
              ))}
            </ul>
          </Cartao>
        </div>

        <Cartao>
          <Subtitulo>Adicionar item</Subtitulo>
          <form action={adicionarItemEstoque} className="space-y-2">
            <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="Código de barras / referência"><input name="codigo" className={classeInput} /></Campo>
            <Campo rotulo="Marca"><input name="marca" className={classeInput} /></Campo>
            <Campo rotulo="Família (liga ao catálogo da autopeça)">
              <select name="familia" className={classeInput} defaultValue="">
                <option value="">Sem ligação</option>
                {familias.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Linha">
              <select name="linha" className={classeInput} defaultValue="primeira">
                <option value="">-</option>
                {(Object.keys(LINHAS_PECA) as LinhaPeca[]).map((l) => <option key={l} value={l}>{LINHAS_PECA[l].nome}</option>)}
              </select>
            </Campo>
            <div className="grid grid-cols-2 gap-2">
              <Campo rotulo="Quantidade"><input name="quantidade" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
              <Campo rotulo="Unidade">
                <select name="unidade" className={classeInput}><option value="un">unidade</option><option value="litro">litro (granel)</option><option value="metro">metro</option></select>
              </Campo>
              <Campo rotulo="Custo (R$)"><input name="custo" type="number" step="0.01" className={classeInput} /></Campo>
              <Campo rotulo="Preço de venda (R$)" ajuda="Não pode passar o da autopeça."><input name="preco_venda" type="number" step="0.01" className={classeInput} /></Campo>
            </div>
            <Campo rotulo="Estoque mínimo"><input name="minimo" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
            <Botao className="w-full">Adicionar</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
