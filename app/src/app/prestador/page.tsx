import Link from "next/link";
import { alternarAgendaAction } from "@/actions/prestador";
import { diaMaisFraco, estatisticasPrestador, listarChamadasAbertas, listarEstoque, listarLaudosDoPrestador, listarOSDoPrestador, obterPrestador, type OSCompleta } from "@/lib/repo";
import { CONFIG_ORCAMENTO, dataBr, formatarHoras, horasEntre } from "@/lib/orcamento";
import { exigirSessao } from "@/lib/sessao";
import { CATEGORIAS, TIPO_OS_LABEL } from "@/lib/tipos";
import { Botao, Cartao, Estatistica, Estrelas, Etiqueta, EtiquetaStatus, Titulo } from "@/components/ui";

// Home do prestador (seção 7.1): quadro kanban para ficar aberto no computador ou na TV da oficina.
function situacaoPrazo(o: OSCompleta): { cor: string; texto: string } {
  const hoje = new Date().toISOString().slice(0, 10);
  if (o.status === "em_andamento" || o.status === "retificacao_pendente") {
    const padrao = o.servico?.tempo_padrao_h ?? 0;
    const decorrido = horasEntre(o.cronometro_inicio ?? o.entrada_em, null);
    if (o.prazo_entrega && hoje > o.prazo_entrega) return { cor: "border-red-500 bg-red-500/10", texto: `ATRASADA (prazo ${dataBr(o.prazo_entrega)})` };
    if (padrao > 0 && decorrido >= padrao) return { cor: "border-amber-400 bg-amber-400/10", texto: `${formatarHoras(decorrido)} de ${padrao} h padrão` };
    if (o.prazo_entrega === hoje) return { cor: "border-amber-400 bg-amber-400/10", texto: "Prazo vence hoje" };
    return { cor: "border-borda bg-superficie", texto: padrao > 0 ? `${formatarHoras(decorrido)} de ${padrao} h padrão` : o.prazo_entrega ? `prazo ${dataBr(o.prazo_entrega)}` : "" };
  }
  return { cor: "border-borda bg-superficie", texto: "" };
}

function Cartaozinho({ o }: { o: OSCompleta }) {
  const sit = situacaoPrazo(o);
  return (
    <Link href={`/prestador/os/${o.id}`} className={`block rounded-lg border p-3 text-sm hover:border-primaria ${sit.cor}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold">#{o.id} {o.servico?.nome ?? o.descricao.slice(0, 28)}</span>
        <Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta>
      </div>
      <div className="text-xs text-texto-suave">{o.veiculo.marca} {o.veiculo.modelo} · {o.veiculo.placa} · {o.cliente.nome}</div>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className="text-texto-suave">{dataBr(o.data_agendada)}{o.funcionario ? ` · ${o.funcionario.nome.split(" ")[0]}` : ""}</span>
        <EtiquetaStatus status={o.status} />
      </div>
      {sit.texto && <div className="mt-1 text-xs font-medium">{sit.texto}</div>}
    </Link>
  );
}

export default async function PrestadorHome() {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id)!;
  const stats = estatisticasPrestador(p.id);
  const ordens = listarOSDoPrestador(p.id);
  const hoje = new Date().toISOString().slice(0, 10);
  const aguardando = ordens.filter((o) => ["solicitada", "orcamento_enviado", "orcamento_recusado", "confirmada", "orcamento_aprovado"].includes(o.status));
  const andamento = ordens.filter((o) => ["em_andamento", "retificacao_pendente"].includes(o.status) && !(o.prazo_entrega && hoje > o.prazo_entrega));
  const atrasadas = ordens.filter((o) => ["em_andamento", "retificacao_pendente"].includes(o.status) && o.prazo_entrega && hoje > o.prazo_entrega);
  const prontas = ordens.filter((o) => o.status === "pronta");
  const chamadas = p.categoria === "lataria" ? listarChamadasAbertas() : [];
  const estoqueBaixo = listarEstoque(p.id).filter((i) => i.quantidade <= i.minimo);
  const laudosPendentes = p.categoria === "vistoria" ? listarLaudosDoPrestador(p.id).filter((l) => l.resultado === "pendente") : [];
  const fraco = diaMaisFraco(p.id);

  const colunas: [string, OSCompleta[], string][] = [
    ["Aguardando aprovação / entrada", aguardando, "text-texto"],
    ["Em andamento", andamento, "text-blue-400"],
    ["Prontos (aguardando cliente)", prontas, "text-purple-400"],
    ["Em atraso", atrasadas, "text-red-400"],
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo sub={`${CATEGORIAS[p.categoria]} · ${p.cidade} · hoje ${dataBr(hoje)}`}>{p.nome}</Titulo>
        <form action={alternarAgendaAction}>
          <Botao variante={p.agenda_aberta ? "secundario" : "primario"}>{p.agenda_aberta ? "Agenda aberta hoje (fechar)" : "Agenda fechada (abrir)"}</Botao>
        </form>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Cartao className="py-4"><div className="text-xs text-texto-suave">Avaliação</div><Estrelas nota={stats.mediaAvaliacao} /></Cartao>
        <Estatistica rotulo="Novos pedidos" valor={ordens.filter((o) => o.status === "solicitada").length} destaque />
        <Estatistica rotulo="Concluídos" valor={stats.concluidos} />
        <Estatistica rotulo="Aceitação" valor={stats.taxaAceitacao === null ? "-" : `${Math.round(stats.taxaAceitacao * 100)}%`} />
        <Estatistica rotulo="Eficiência (padrão/real)" valor={stats.eficiencia === null ? "-" : `${stats.eficiencia}x`} />
        <Estatistica rotulo="Entregas atrasadas" valor={stats.atrasados} />
      </div>

      <div className="mb-6 flex flex-wrap gap-2 text-xs">
        {stats.selos.map((sl) => <Etiqueta key={sl} cor="green">{sl}</Etiqueta>)}
        {chamadas.length > 0 && <Link href="/prestador/chamadas"><Etiqueta cor="amber">{chamadas.length} chamada(s) de leilão aguardando proposta</Etiqueta></Link>}
        {estoqueBaixo.length > 0 && <Link href="/prestador/estoque"><Etiqueta cor="red">{estoqueBaixo.length} item(ns) no estoque mínimo</Etiqueta></Link>}
        {laudosPendentes.length > 0 && <Link href="/prestador/laudos"><Etiqueta cor="amber">{laudosPendentes.length} laudo(s) pendente(s)</Etiqueta></Link>}
        {fraco.quantidade <= 1 && ordens.length > 2 && (
          <Link href="/prestador/promocoes"><Etiqueta cor="primaria">Sugestão: {fraco.dia} está vazia, criar promoção?</Etiqueta></Link>
        )}
      </div>

      {/* Patrocínio B2B no painel (seção 7.1) */}
      <div className="mb-6 rounded-lg border border-borda bg-superficie-2 px-4 py-2 text-xs text-texto-suave">
        <span className="font-semibold text-texto">Patrocinado:</span> Motul Lubrificantes · óleo a granel com entrega em 24 h para parceiros do app. Equipamentos: scanner com retorno em 14 meses pela demanda da região.
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {colunas.map(([titulo, lista, cor]) => (
          <section key={titulo} className="rounded-xl border border-borda bg-superficie-2/50 p-3">
            <h2 className={`mb-3 flex items-center justify-between text-sm font-bold uppercase tracking-wide ${cor}`}>
              {titulo} <span className="rounded-full bg-superficie px-2 py-0.5 text-xs text-texto">{lista.length}</span>
            </h2>
            <div className="space-y-2">
              {lista.length === 0 && <p className="text-xs text-texto-suave">Nada aqui.</p>}
              {lista.map((o) => <Cartaozinho key={o.id} o={o} />)}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-4 text-xs text-texto-suave">
        Cartão amarelo: perto do tempo padrão ou do prazo. Vermelho: atrasado (tolerância de {CONFIG_ORCAMENTO.toleranciaAtrasoDias} dias antes de pesar na mão de obra, legalidade a validar).
        Ver <Link href="/prestador/historico" className="text-primaria underline">histórico</Link> de OS finalizadas.
      </p>
    </>
  );
}
