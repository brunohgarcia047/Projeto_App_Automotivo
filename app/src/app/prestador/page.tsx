import Link from "next/link";
import { estatisticasPrestador, listarOSDoPrestador, obterPrestador, type OSCompleta } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, Vazio } from "@/components/ui";

function ListaOS({ ordens, vazio }: { ordens: OSCompleta[]; vazio: string }) {
  if (ordens.length === 0) return <Vazio>{vazio}</Vazio>;
  return (
    <div className="space-y-2">
      {ordens.map((o) => (
        <Link
          key={o.id}
          href={`/prestador/os/${o.id}`}
          className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3 hover:bg-zinc-50"
        >
          <div>
            <span className="font-medium">OS #{o.id}</span>{" "}
            <span className="text-sm text-zinc-600">{o.servico?.nome ?? "Diagnóstico"} · {o.cliente.nome}</span>
            <div className="text-xs text-zinc-500">
              {o.veiculo.marca} {o.veiculo.modelo} ({o.veiculo.placa}) · {dataBr(o.data_agendada)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Etiqueta>{o.tipo}</Etiqueta>
            <EtiquetaStatus status={o.status} />
          </div>
        </Link>
      ))}
    </div>
  );
}

export default async function PrestadorHome() {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id)!;
  const stats = estatisticasPrestador(p.id);
  const ordens = listarOSDoPrestador(p.id);
  const pendentes = ordens.filter((o) => o.status === "solicitada");
  const ativas = ordens.filter((o) =>
    ["confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado", "em_andamento"].includes(o.status)
  );
  const encerradas = ordens.filter((o) => ["concluida", "recusada", "cancelada"].includes(o.status));

  return (
    <>
      <Titulo sub={`${CATEGORIAS[p.categoria]} · ${p.cidade}`}>{p.nome}</Titulo>

      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <Cartao>
          <div className="text-xs text-zinc-500">Avaliação</div>
          <Estrelas nota={stats.mediaAvaliacao} />
        </Cartao>
        <Cartao>
          <div className="text-xs text-zinc-500">Pedidos pendentes</div>
          <div className="text-2xl font-semibold">{pendentes.length}</div>
        </Cartao>
        <Cartao>
          <div className="text-xs text-zinc-500">Concluídos</div>
          <div className="text-2xl font-semibold">{stats.concluidos}</div>
        </Cartao>
        <Cartao>
          <div className="text-xs text-zinc-500">Taxa de aceitação</div>
          <div className="text-2xl font-semibold">
            {stats.taxaAceitacao === null ? "-" : `${Math.round(stats.taxaAceitacao * 100)}%`}
          </div>
        </Cartao>
      </div>
      <p className="mb-6 text-xs text-zinc-500">
        Dica: confirmar pedidos rápido e recusar só com motivo legítimo melhora sua posição na lista.
      </p>

      <section className="mb-8">
        <Subtitulo>Novos pedidos (confirme em minutos)</Subtitulo>
        <ListaOS ordens={pendentes} vazio="Nenhum pedido aguardando confirmação." />
      </section>
      <section className="mb-8">
        <Subtitulo>Em atendimento</Subtitulo>
        <ListaOS ordens={ativas} vazio="Nenhuma OS em atendimento." />
      </section>
      <section>
        <Subtitulo>Encerradas</Subtitulo>
        <ListaOS ordens={encerradas} vazio="Nenhuma OS encerrada." />
      </section>
    </>
  );
}
