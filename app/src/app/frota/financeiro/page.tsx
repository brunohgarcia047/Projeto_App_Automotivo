import Link from "next/link";
import { custosDaFrota, listarPedidosFrota, listarFila } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Cartao, Estatistica, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

// Financeiro do frotista: só o administrador vê (o mecânico não).
export default async function FinanceiroFrotaPage() {
  const ctx = await exigirFrota({ modulo: "financeiro", permissao: "financeiro" });
  const custos = custosDaFrota(ctx.frota).sort((a, b) => b.total - a.total);
  const pedidos = listarPedidosFrota(ctx.frota.id);
  const total = custos.reduce((s, c) => s + c.total, 0);
  const emAndamento = listarFila(ctx.frota.id).reduce((s, t) => s + t.custo_pecas + t.custo_mao_obra, 0);
  const pedidosValor = pedidos.reduce((s, p) => s + p.valor, 0);
  return (
    <>
      <Titulo sub="Custo total por veículo, com sinal de veículo gastando demais, e pedidos de peças feitos direto pelo mecânico, ligados ao carro e à tarefa.">Financeiro da frota</Titulo>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Estatistica rotulo="Custo de manutenções concluídas" valor={moeda(total)} destaque />
        <Estatistica rotulo="Em andamento (peças + mão de obra)" valor={moeda(emAndamento)} />
        <Estatistica rotulo="Pedidos diretos de peças" valor={moeda(pedidosValor)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Custo por veículo</Subtitulo>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Veículo</th><th className="py-1 text-right">Custo total</th><th className="py-1 text-right">R$/km</th><th></th></tr></thead>
            <tbody className="divide-y divide-borda">
              {custos.map((c) => (
                <tr key={c.veiculo.id}>
                  <td className="py-2"><Link href={`/frota/veiculos/${c.veiculo.id}`} className="text-primaria hover:underline">{c.veiculo.placa}</Link> <span className="text-xs text-texto-suave">{c.veiculo.modelo}</span></td>
                  <td className="py-2 text-right">{moeda(c.total)}</td>
                  <td className="py-2 text-right text-xs">{c.porKm ?? "-"}</td>
                  <td className="py-2 text-right">{c.gastandoDemais && <Etiqueta cor="red">gastando demais</Etiqueta>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-texto-suave">Sinaliza quando o custo passa da média da frota somada a {Math.round(ctx.frota.gasto_excessivo_pct * 100)}%.</p>
        </Cartao>
        <Cartao>
          <Subtitulo>Pedidos de peças do mecânico</Subtitulo>
          {pedidos.length === 0 ? <p className="text-sm text-texto-suave">Nenhum pedido.</p> : (
            <ul className="divide-y divide-borda text-sm">
              {pedidos.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <span>
                    <span className="font-medium">{p.descricao}</span> × {p.quantidade}
                    <span className="block text-xs text-texto-suave">{p.placa}{p.tarefa_id ? ` · tarefa #${p.tarefa_id}` : ""} · {dataHoraBr(p.criado_em)}</span>
                  </span>
                  <span className="text-right">{moeda(p.valor)}<span className="block"><Etiqueta cor={p.status === "entregue" ? "green" : "amber"}>{p.status}</Etiqueta></span></span>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </>
  );
}
