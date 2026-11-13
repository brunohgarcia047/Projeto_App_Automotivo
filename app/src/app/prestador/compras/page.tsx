import { atualizarPedido, pedirPeca } from "@/actions/prestador";
import { demandaServico, listarFamilias, listarPedidosCompra, listarServicos, obterPrestador, pecasPorFamilia } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { LINHAS_PECA, type LinhaPeca } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function ComprasPage(props: PageProps<"/prestador/compras">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const p = obterPrestador(s.id)!;
  const familias = listarFamilias();
  const familia = typeof sp.familia === "string" && familias.includes(sp.familia) ? sp.familia : familias[0];
  const opcoes = pecasPorFamilia(familia);
  const linhas: LinhaPeca[] = ["original", "primeira", "economica", "usada"];
  const pedidos = listarPedidosCompra(s.id);
  const servicosCat = listarServicos(p.categoria).slice(0, 4);

  return (
    <>
      <Titulo sub="Catálogo das autopeças parceiras com as três linhas lado a lado, preço, prazo e loja. Pedido automático pela OS e manual para estoque. Sem comissão nas compras do prestador.">
        Compras (peças e equipamentos)
      </Titulo>
      {sp.pedido && <Aviso tipo="sucesso">Pedido feito. Quando chegar, marque como entregue: entra no estoque com a nota.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <form className="mb-3 flex gap-2">
              <select name="familia" className={classeInput} defaultValue={familia}>
                {familias.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <Botao variante="secundario">Comparar</Botao>
            </form>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {linhas.map((l) => {
                const peca = opcoes.find((o) => o.linha === l);
                return (
                  <div key={l} className={`rounded-lg border p-3 ${peca ? "border-borda" : "border-dashed border-borda opacity-50"}`}>
                    <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">{LINHAS_PECA[l].nome}</div>
                    {peca ? (
                      <>
                        <div className="mt-1 text-lg font-bold text-primaria">{moeda(peca.preco)}</div>
                        <div className="text-xs text-texto-suave">{peca.marca} · {peca.codigo}</div>
                        <div className="text-xs text-texto-suave">garantia {peca.garantia_meses} m · prazo {peca.prazo_dias} d · estoque {peca.estoque}</div>
                        <div className="text-xs text-texto-suave">AutoPeças Central</div>
                        <form action={pedirPeca} className="mt-2 flex gap-1">
                          <input type="hidden" name="peca_id" value={peca.id} />
                          <input name="quantidade" type="number" min={1} defaultValue={1} className="w-14 rounded border border-borda bg-superficie-2 px-1 py-1 text-xs" />
                          <button className="flex-1 rounded bg-primaria px-2 py-1 text-xs font-bold text-primaria-texto">Pedir</button>
                        </form>
                      </>
                    ) : (
                      <div className="mt-2 text-xs">Sem oferta</div>
                    )}
                  </div>
                );
              })}
            </div>
          </Cartao>

          <Cartao>
            <Subtitulo>Pedidos</Subtitulo>
            {pedidos.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum pedido.</p>
            ) : (
              <ul className="divide-y divide-borda text-sm">
                {pedidos.map((pd) => (
                  <li key={pd.id} className="flex items-center justify-between py-2">
                    <span>
                      #{pd.id} · {pd.peca.familia} {pd.peca.marca} × {pd.quantidade} · {moeda(pd.peca.preco * pd.quantidade)}
                      {pd.os_id && <span className="text-xs text-texto-suave"> · automático da OS #{pd.os_id}</span>}
                      <span className="block text-xs text-texto-suave">{dataHoraBr(pd.criado_em)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Etiqueta cor={pd.status === "entregue" ? "green" : pd.status === "devolvido" ? "red" : "amber"}>{pd.status}</Etiqueta>
                      {pd.status === "pedido" && (
                        <form action={atualizarPedido} className="flex gap-1">
                          <input type="hidden" name="pedido_id" value={pd.id} />
                          <button name="acao" value="receber" className="rounded border border-borda px-2 py-0.5 text-xs">recebi</button>
                          <button name="acao" value="devolver" className="rounded border border-borda px-2 py-0.5 text-xs">devolver (foto)</button>
                        </form>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Equipamentos: retorno com dados da região</Subtitulo>
            <p className="mb-2 text-xs text-texto-suave">Fornecedores vendem e patrocinam. O app mostra a demanda real dos últimos 90 dias para você decidir.</p>
            <ul className="space-y-2 text-sm">
              {servicosCat.map((sv) => {
                const demanda = demandaServico(sv.id);
                return (
                  <li key={sv.id} className="rounded-lg bg-superficie-2 p-2">
                    <div className="font-medium">{sv.nome}</div>
                    <div className="text-xs text-texto-suave">{demanda} pedido(s) na região em 90 dias · mão de obra {moeda(sv.tempo_padrao_h * p.valor_hora)} cada</div>
                  </li>
                );
              })}
              <li className="rounded-lg border border-primaria/40 bg-primaria/10 p-2 text-xs">
                <span className="font-semibold">Patrocinado:</span> máquina de câmbio automático R$ 25 mil. Com a demanda da região, se paga após ~40 trocas.
              </li>
            </ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
