import { listarTodasOS, resumoAdmin } from "@/lib/repo";
import { calcularOrcamento, dataBr, moeda } from "@/lib/orcamento";
import { PAGAMENTO_LABEL, TIPO_OS_LABEL } from "@/lib/tipos";
import { Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo } from "@/components/ui";

export default async function AdminHome() {
  const r = resumoAdmin();
  const ordens = listarTodasOS();
  const receitaApp = ordens
    .filter((o) => o.status === "concluida")
    .reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem).taxaApp, 0);
  const retido = ordens
    .filter((o) => o.pagamento === "retido")
    .reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { incluirRetificacao: false }).total, 0);

  const cartoes: [string, string | number][] = [
    ["Clientes", r.clientes],
    ["Veículos", r.veiculos],
    ["Prestadores", r.prestadores],
    ["OS total", r.ordens],
    ["OS concluídas", r.concluidas],
    ["OS pendentes", r.pendentes],
    ["Pagamentos retidos", `${r.retidos} (${moeda(retido)})`],
    ["Receita do app (taxa)", moeda(receitaApp)],
    ["Chamadas de leilão abertas", r.chamadasAbertas],
    ["Categorias a revisar", r.categoriasEmAnalise],
    ["Avaliações", r.avaliacoes],
  ];

  return (
    <>
      <Titulo sub="Tela do desenvolvedor: métricas gerais e todas as ordens de serviço. Valores retidos ficam no gateway; o app só instrui a liberação.">
        Visão geral
      </Titulo>
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        {cartoes.map(([rotulo, valor]) => (
          <Cartao key={rotulo}>
            <div className="text-xs text-zinc-500">{rotulo}</div>
            <div className="text-xl font-semibold">{valor}</div>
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
              <th className="py-1">Tipo</th>
              <th className="py-1">Data</th>
              <th className="py-1">Pagamento</th>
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
                  <td className="py-2">{o.servico?.nome ?? o.descricao.slice(0, 30)}</td>
                  <td className="py-2"><Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta></td>
                  <td className="py-2">{dataBr(o.data_agendada)}</td>
                  <td className="py-2 text-xs">{PAGAMENTO_LABEL[o.pagamento]}</td>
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
