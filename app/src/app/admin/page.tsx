import { listarTodasOS, resumoAdmin } from "@/lib/repo";
import { calcularOrcamento, dataBr, moeda } from "@/lib/orcamento";
import { Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo } from "@/components/ui";

export default async function AdminHome() {
  const r = resumoAdmin();
  const ordens = listarTodasOS();
  const receitaApp = ordens
    .filter((o) => o.status === "concluida")
    .reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem).taxaApp, 0);

  const cartoes: [string, string | number][] = [
    ["Clientes", r.clientes],
    ["Veículos", r.veiculos],
    ["Prestadores", r.prestadores],
    ["OS total", r.ordens],
    ["OS concluídas", r.concluidas],
    ["OS pendentes", r.pendentes],
    ["Avaliações", r.avaliacoes],
    ["Receita do app (taxa)", moeda(receitaApp)],
  ];

  return (
    <>
      <Titulo sub="Tela do desenvolvedor: métricas gerais e todas as ordens de serviço.">Visão geral</Titulo>
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        {cartoes.map(([rotulo, valor]) => (
          <Cartao key={rotulo}>
            <div className="text-xs text-zinc-500">{rotulo}</div>
            <div className="text-2xl font-semibold">{valor}</div>
          </Cartao>
        ))}
      </div>

      <Subtitulo>Todas as ordens de serviço</Subtitulo>
      <Cartao>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-zinc-500">
            <tr>
              <th className="py-1">OS</th>
              <th className="py-1">Cliente</th>
              <th className="py-1">Prestador</th>
              <th className="py-1">Serviço</th>
              <th className="py-1">Data</th>
              <th className="py-1">Origem</th>
              <th className="py-1">Status</th>
              <th className="py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {ordens.map((o) => {
              const total = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem).total;
              return (
                <tr key={o.id}>
                  <td className="py-2">#{o.id}</td>
                  <td className="py-2">{o.cliente.nome}</td>
                  <td className="py-2">{o.prestador.nome}</td>
                  <td className="py-2">{o.servico?.nome ?? "Diagnóstico"}</td>
                  <td className="py-2">{dataBr(o.data_agendada)}</td>
                  <td className="py-2"><Etiqueta>{o.origem}</Etiqueta></td>
                  <td className="py-2"><EtiquetaStatus status={o.status} /></td>
                  <td className="py-2 text-right">{o.itens.length ? moeda(total) : "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
