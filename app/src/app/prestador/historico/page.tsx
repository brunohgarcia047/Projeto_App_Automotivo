import Link from "next/link";
import { alertasDoVeiculo, buscarOSDoPrestador, garantiasVigentes, listarOSDoPrestador, obterVeiculo } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, formatarHoras, horasEntre } from "@/lib/orcamento";
import { TIPO_OS_LABEL } from "@/lib/tipos";
import { Botao, Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function HistoricoPage(props: PageProps<"/prestador/historico">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const busca = typeof sp.q === "string" ? sp.q.trim() : "";
  const ordens = (busca ? buscarOSDoPrestador(s.id, busca) : listarOSDoPrestador(s.id)).filter((o) => ["concluida", "cancelada", "recusada"].includes(o.status) || busca);
  const garantias = garantiasVigentes(undefined, s.id);
  // Aviso de retorno (seção 7.5): clientes atendidos com manutenção próxima.
  const veiculosAtendidos = [...new Set(listarOSDoPrestador(s.id).filter((o) => o.status === "concluida").map((o) => o.veiculo_id))];
  const retornos = veiculosAtendidos
    .map((vid) => obterVeiculo(vid)!)
    .map((v) => ({ v, alertas: alertasDoVeiculo(v) }))
    .filter((x) => x.alertas.length > 0);

  return (
    <>
      <Titulo sub="OS finalizadas com busca por placa ou nome. Ficha completa com vistorias, peças, retificações e tempo. Garantias com prazo e aviso de retorno.">
        Serviços prestados e histórico
      </Titulo>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={busca} className={classeInput} placeholder="Placa ou nome do cliente" />
        <Botao variante="secundario">Buscar</Botao>
      </form>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {ordens.length === 0 ? (
            <Vazio>Nenhuma OS encontrada.</Vazio>
          ) : (
            <div className="space-y-2">
              {ordens.map((o) => (
                <Link key={o.id} href={`/prestador/os/${o.id}`} className="block rounded-lg border border-borda bg-superficie px-4 py-3 hover:bg-superficie-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">OS #{o.id} · {o.servico?.nome ?? o.descricao.slice(0, 40)}</span>
                    <span className="flex gap-2"><Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta><EtiquetaStatus status={o.status} /></span>
                  </div>
                  <div className="text-xs text-texto-suave">
                    {o.veiculo.placa} · {o.veiculo.marca} {o.veiculo.modelo} · {o.cliente.nome} · {dataBr(o.data_agendada)}
                    {o.cronometro_inicio && ` · tempo ${formatarHoras(horasEntre(o.cronometro_inicio, o.cronometro_fim))}`}
                    {o.itens.some((i) => i.justificativa) && " · com retificação"}
                    {o.funcionario && ` · ${o.funcionario.nome}`}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Garantias vigentes</Subtitulo>
            {garantias.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhuma.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {garantias.slice(0, 8).map((g) => (
                  <li key={`${g.os.id}-${g.item.id}`} className="flex justify-between">
                    <span>OS #{g.os.id} · {g.item.descricao.slice(0, 28)}</span>
                    <Etiqueta cor={g.diasRestantes < 30 ? "amber" : "green"}>{g.diasRestantes}d</Etiqueta>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-texto-suave">OS de garantia é ligada à original e sem cobrança.</p>
          </Cartao>
          <Cartao>
            <Subtitulo>Aviso de retorno</Subtitulo>
            {retornos.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum cliente perto da próxima revisão.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {retornos.map((r) => (
                  <li key={r.v.id}>
                    <span className="font-medium">{r.v.placa}</span> {r.v.marca} {r.v.modelo}: {r.alertas.map((a) => a.servico.nome).join(", ")}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-texto-suave">Na versão final o app notifica o cliente e sugere agendar com você.</p>
          </Cartao>
        </div>
      </div>
    </>
  );
}
