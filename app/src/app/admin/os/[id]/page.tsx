import Link from "next/link";
import { notFound } from "next/navigation";
import { obterOS } from "@/lib/repo";
import { calcularOrcamento, dataBr, dataHoraBr, moeda } from "@/lib/orcamento";
import { PAGAMENTO_LABEL, TIPO_OS_LABEL } from "@/lib/tipos";
import { Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo } from "@/components/ui";

export default async function OSAdminPage(props: PageProps<"/admin/os/[id]">) {
  const { id } = await props.params;
  const os = obterOS(Number(id));
  if (!os) notFound();
  const r = calcularOrcamento(os.itens, os.prestador.valor_hora, os.origem, { desconto: os.desconto });
  const pecas = os.itens.filter((i) => i.tipo === "peca");
  const mao = os.itens.filter((i) => i.tipo === "mao_de_obra");
  const fechados = os.itens.filter((i) => i.tipo === "valor_fechado");
  const linhas = [
    ["Criada", os.criado_em],
    ["Confirmada", os.confirmado_em],
    ["Entrada do veículo", os.entrada_em],
    ["Serviço iniciado", os.cronometro_inicio],
    ["Serviço terminado", os.cronometro_fim],
    ["Última atualização", os.atualizado_em],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <Titulo sub={`${os.cliente.nome} · ${os.prestador.nome}`}>OS #{os.id} · {os.servico?.nome ?? os.descricao.slice(0, 40)}</Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <EtiquetaStatus status={os.status} />
        <Etiqueta>{PAGAMENTO_LABEL[os.pagamento]}</Etiqueta>
        <Etiqueta>{TIPO_OS_LABEL[os.tipo]}</Etiqueta>
        <Etiqueta cor={os.origem === "qr" ? "blue" : "zinc"}>{os.origem === "qr" ? "Cliente da oficina" : "Cliente do app"}</Etiqueta>
        {os.disputas.length > 0 && <Link href="/admin/disputas"><Etiqueta cor="red">{os.disputas.length} disputa(s)</Etiqueta></Link>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Orçamento</Subtitulo>
            {os.itens.length === 0 ? (
              <p className="text-sm text-texto-suave">Sem itens</p>
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-borda">
                  {pecas.length > 0 && <tr><td colSpan={2} className="pt-1 text-xs font-semibold uppercase text-texto-suave">Peças</td></tr>}
                  {pecas.map((i) => <tr key={i.id}><td className="py-1.5">{i.descricao} × {i.quantidade}{i.retificacao ? " (retificação)" : ""}</td><td className="py-1.5 text-right">{moeda(i.quantidade * i.valor_unit)}</td></tr>)}
                  {mao.length > 0 && <tr><td colSpan={2} className="pt-3 text-xs font-semibold uppercase text-texto-suave">Mão de obra</td></tr>}
                  {mao.map((i) => <tr key={i.id}><td className="py-1.5">{i.descricao} · {i.horas} h</td><td className="py-1.5 text-right">{moeda(i.horas * os.prestador.valor_hora)}</td></tr>)}
                  {fechados.length > 0 && <tr><td colSpan={2} className="pt-3 text-xs font-semibold uppercase text-texto-suave">Valor fechado</td></tr>}
                  {fechados.map((i) => <tr key={i.id}><td className="py-1.5">{i.descricao}</td><td className="py-1.5 text-right">{moeda(i.quantidade * i.valor_unit)}</td></tr>)}
                </tbody>
              </table>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Vistorias</Subtitulo>
            {os.vistorias.length === 0 ? <p className="text-sm text-texto-suave">Nenhuma vistoria</p> : (
              <ul className="space-y-1 text-sm">
                {os.vistorias.map((v) => <li key={v.id}>{v.tipo.replace(/_/g, " ")} · {v.autor} · {dataHoraBr(v.data)}{v.observacoes ? ` · ${v.observacoes}` : ""}</li>)}
              </ul>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Histórico</Subtitulo>
            <ul className="space-y-1.5 border-l border-borda pl-4 text-sm">
              {linhas.map(([l, v]) => <li key={l}><span className="font-medium">{l}</span> <span className="text-texto-suave">· {dataHoraBr(v)}</span></li>)}
            </ul>
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Divisão do pagamento</Subtitulo>
            <div className="space-y-1.5 text-sm">
              <Linha l="Peças" v={moeda(r.pecas)} />
              <Linha l="Margem da oficina sobre peças" v={moeda(r.margemPecas)} />
              <Linha l={`Mão de obra (${r.horas} h)`} v={moeda(r.maoDeObra)} />
              {r.valoresFechados > 0 && <Linha l="Valor fechado" v={moeda(r.valoresFechados)} />}
              {os.desconto > 0 && <Linha l="Desconto" v={`- ${moeda(os.desconto)}`} />}
              <Linha l="Subtotal (oficina)" v={moeda(r.subtotal)} forte />
              <Linha l={`Taxa do app (${(r.taxaPercentual * 100).toLocaleString("pt-BR")}%)`} v={moeda(r.taxaApp)} />
              <div className="flex justify-between border-t-2 border-texto pt-2 font-bold"><span>Total pago pelo cliente</span><span>{moeda(r.total)}</span></div>
            </div>
          </Cartao>
          <Cartao>
            <Subtitulo>Dados</Subtitulo>
            <dl className="space-y-1.5 text-sm">
              <Linha l="Veículo" v={`${os.veiculo.marca} ${os.veiculo.modelo} (${os.veiculo.placa})`} />
              <Linha l="Agendada" v={os.data_agendada ? dataBr(os.data_agendada) : "-"} />
              <Linha l="Prazo de entrega" v={os.prazo_entrega ? dataBr(os.prazo_entrega) : "-"} />
              <Linha l="Saída" v={os.saida_status} />
              {os.funcionario && <Linha l="Mecânico" v={os.funcionario.nome} />}
              {os.avaliacao && <Linha l="Avaliação" v={`${os.avaliacao.nota} de 5`} />}
            </dl>
          </Cartao>
        </div>
      </div>
      <p className="mt-6 text-sm"><Link href="/admin" className="text-primaria hover:underline">Voltar às ordens de serviço</Link></p>
    </>
  );
}

function Linha({ l, v, forte }: { l: string; v: string; forte?: boolean }) {
  return <div className={`flex justify-between gap-3 ${forte ? "font-semibold" : ""}`}><span className="text-texto-suave">{l}</span><span className="text-right">{v}</span></div>;
}
