import { adicionarItemOficina, movimentarItemOficina } from "@/actions/frota";
import { listarEstoque } from "@/lib/frota";
import { listarMovimentos, listarPedidosCompra } from "@/lib/repo";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Minha oficina: usa o mesmo módulo das oficinas parceiras (estoque e pedidos de peças).
export default async function OficinaPropriaPage(props: PageProps<"/frota/oficina">) {
  const ctx = await exigirFrota({ modulo: "oficina_propria", permissao: "oficina" });
  const sp = await props.searchParams;
  const oficinaId = ctx.frota.oficina_id!;
  const itens = listarEstoque(oficinaId);
  const movimentos = listarMovimentos(oficinaId).slice(0, 12);
  const pedidos = listarPedidosCompra(oficinaId);
  const baixos = itens.filter((i) => i.quantidade <= i.minimo);
  return (
    <>
      <Titulo sub="Oficina própria com o selo de oficina própria, em primeiro lugar para os usuários da frota. Aceita produto a granel em litros; cada serviço desconta o que foi usado.">
        Minha oficina <Etiqueta cor="primaria">oficina própria</Etiqueta>
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {baixos.length > 0 && <Aviso tipo="info">Estoque baixo: {baixos.map((b) => `${b.nome} (${b.quantidade} ${b.unidade})`).join(", ")}. Encomende peças pela fila ou em Compras.</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Estoque</Subtitulo>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Item</th><th className="py-1 text-right">Quantidade</th>{ctx.perm.financeiro && <th className="py-1 text-right">Custo</th>}<th className="py-1 text-right">Mínimo</th></tr></thead>
              <tbody className="divide-y divide-borda">
                {itens.map((i) => (
                  <tr key={i.id} className={i.quantidade <= i.minimo ? "bg-red-500/10" : ""}>
                    <td className="py-2"><div>{i.nome}</div><div className="text-xs text-texto-suave">{i.codigo} · {i.marca}</div></td>
                    <td className="py-2 text-right">{i.quantidade} {i.unidade}{i.unidade === "litro" && <span className="ml-1 text-xs text-texto-suave">(granel)</span>}</td>
                    {ctx.perm.financeiro && <td className="py-2 text-right">{moeda(i.custo)}/{i.unidade}</td>}
                    <td className="py-2 text-right">{i.minimo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
          <Cartao>
            <Subtitulo>Movimentar</Subtitulo>
            <form action={movimentarItemOficina} className="grid gap-2 sm:grid-cols-4">
              <Campo rotulo="Item"><select name="item_id" className={classeInput}>{itens.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></Campo>
              <Campo rotulo="Tipo"><select name="tipo" className={classeInput}><option value="entrada">Entrada</option><option value="saida">Saída</option><option value="ajuste">Ajuste</option></select></Campo>
              <Campo rotulo="Quantidade"><input name="quantidade" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
              <div className="flex items-end"><Botao variante="secundario" className="w-full">Registrar</Botao></div>
              <div className="sm:col-span-4"><Campo rotulo="Motivo"><input name="motivo" className={classeInput} /></Campo></div>
            </form>
          </Cartao>
          <Cartao>
            <Subtitulo>Últimos movimentos</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {movimentos.map((m) => (
                <li key={m.id} className="flex justify-between py-1"><span><Etiqueta cor={m.tipo === "entrada" ? "green" : m.tipo === "saida" ? "red" : "amber"}>{m.tipo}</Etiqueta> {m.item_nome} · {m.quantidade} <span className="text-xs text-texto-suave">{m.motivo}</span></span><span className="text-xs text-texto-suave">{dataHoraBr(m.data)}</span></li>
              ))}
            </ul>
          </Cartao>
          <Cartao>
            <Subtitulo>Pedidos de peças aos lojistas</Subtitulo>
            {pedidos.length === 0 ? <p className="text-sm text-texto-suave">Nenhum pedido.</p> : (
              <ul className="divide-y divide-borda text-sm">{pedidos.map((p) => <li key={p.id} className="flex justify-between py-1"><span>#{p.id} {p.peca.familia} · {p.peca.marca} × {p.quantidade}</span><Etiqueta cor={p.status === "entregue" ? "green" : "amber"}>{p.status}</Etiqueta></li>)}</ul>
            )}
          </Cartao>
        </div>
        <Cartao>
          <Subtitulo>Adicionar item</Subtitulo>
          <form action={adicionarItemOficina} className="space-y-2">
            <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="Código"><input name="codigo" className={classeInput} /></Campo>
            <Campo rotulo="Marca"><input name="marca" className={classeInput} /></Campo>
            <div className="grid grid-cols-2 gap-2">
              <Campo rotulo="Quantidade"><input name="quantidade" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
              <Campo rotulo="Unidade"><select name="unidade" className={classeInput}><option value="un">unidade</option><option value="litro">litro (granel)</option></select></Campo>
              <Campo rotulo="Custo (R$)"><input name="custo" type="number" step="0.01" className={classeInput} /></Campo>
              <Campo rotulo="Estoque mínimo"><input name="minimo" type="number" step="0.5" min={0} defaultValue={1} className={classeInput} /></Campo>
            </div>
            <Botao className="w-full">Adicionar</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
