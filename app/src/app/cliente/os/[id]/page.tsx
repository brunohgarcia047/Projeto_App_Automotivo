import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { avaliarServico, cancelarOS, responderOrcamento } from "@/actions/cliente";
import { obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { MOTIVO_RECUSA_LABEL } from "@/lib/tipos";
import { TabelaOrcamento } from "@/components/Orcamento";
import { Aviso, Botao, Campo, Cartao, Estrelas, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function OSClientePage(props: PageProps<"/cliente/os/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const os = obterOS(Number(id));
  if (!os) notFound();
  if (os.cliente_id !== s.id) redirect("/cliente");

  return (
    <>
      <Titulo
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/cliente/prestadores/${os.prestador.id}`} className="text-blue-700 hover:underline">
              {os.prestador.nome}
            </Link>
            · {os.veiculo.marca} {os.veiculo.modelo} ({os.veiculo.placa}) · {dataBr(os.data_agendada)}
            <Etiqueta>{os.tipo}</Etiqueta>
            <EtiquetaStatus status={os.status} />
          </span>
        }
      >
        OS #{os.id} · {os.servico?.nome ?? "Diagnóstico"}
      </Titulo>
      {sp.criada && (
        <Aviso tipo="sucesso">
          Solicitação enviada! O prestador tem alguns minutos para confirmar. Você será avisado.
        </Aviso>
      )}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {os.descricao && (
            <Cartao>
              <Subtitulo>Sua descrição</Subtitulo>
              <p className="text-sm text-zinc-700">{os.descricao}</p>
            </Cartao>
          )}

          {os.status === "recusada" && (
            <Aviso tipo="erro">
              O prestador recusou o pedido. Motivo: {os.motivo_recusa ? MOTIVO_RECUSA_LABEL[os.motivo_recusa] : "não informado"}.
              <Link href="/cliente/prestadores" className="ml-2 underline">Buscar outro prestador</Link>
            </Aviso>
          )}

          {os.itens.length > 0 && (
            <Cartao>
              <Subtitulo>Orçamento</Subtitulo>
              <TabelaOrcamento itens={os.itens} valorHora={os.prestador.valor_hora} origem={os.origem} />
              <p className="mt-2 text-xs text-zinc-500">
                Itens com * têm explicação padrão do app e, quando houver, a explicação do mecânico.
              </p>
            </Cartao>
          )}

          {os.observacao_prestador && (
            <Cartao>
              <Subtitulo>Observações do prestador</Subtitulo>
              <p className="text-sm text-zinc-700">{os.observacao_prestador}</p>
            </Cartao>
          )}
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Ações</Subtitulo>
            {os.status === "solicitada" && (
              <>
                <p className="mb-3 text-sm text-zinc-600">Aguardando o prestador confirmar.</p>
                <form action={cancelarOS}>
                  <input type="hidden" name="os_id" value={os.id} />
                  <Botao variante="secundario" className="w-full">Cancelar pedido</Botao>
                </form>
              </>
            )}
            {os.status === "confirmada" && (
              <p className="text-sm text-zinc-600">
                Confirmado! O prestador fará a vistoria de entrada e o diagnóstico, depois envia o orçamento.
              </p>
            )}
            {os.status === "orcamento_enviado" && (
              <form action={responderOrcamento} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <p className="mb-2 text-sm text-zinc-600">
                  Revise o orçamento ao lado. Ao aprovar, o valor fica reservado e o serviço começa.
                </p>
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar orçamento</Botao>
                <Botao name="decisao" value="recusar" variante="secundario" className="w-full">Recusar orçamento</Botao>
                {os.tipo === "corretiva" && (
                  <p className="text-xs text-zinc-500">Se recusar, são cobradas 2 horas de diagnóstico.</p>
                )}
              </form>
            )}
            {os.status === "orcamento_aprovado" && (
              <p className="text-sm text-zinc-600">Orçamento aprovado. Aguardando o prestador iniciar.</p>
            )}
            {os.status === "orcamento_recusado" && (
              <p className="text-sm text-zinc-600">Você recusou o orçamento. O prestador pode enviar uma nova proposta.</p>
            )}
            {os.status === "em_andamento" && (
              <p className="text-sm text-zinc-600">Serviço em andamento na oficina.</p>
            )}
            {os.status === "cancelada" && <p className="text-sm text-zinc-600">Pedido cancelado.</p>}
            {os.status === "concluida" && !os.avaliacao && (
              <form action={avaliarServico} className="space-y-3">
                <input type="hidden" name="os_id" value={os.id} />
                <p className="text-sm text-zinc-600">Serviço concluído. Avalie o prestador (1 a 5 estrelas).</p>
                <Campo rotulo="Nota">
                  <select name="nota" className={classeInput} defaultValue="5">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
                    ))}
                  </select>
                </Campo>
                <Campo rotulo="Comentário">
                  <textarea name="comentario" rows={2} className={classeInput} />
                </Campo>
                <Botao className="w-full">Enviar avaliação</Botao>
              </form>
            )}
            {os.status === "concluida" && os.avaliacao && (
              <div className="text-sm">
                <p className="mb-1 text-zinc-600">Sua avaliação:</p>
                <Estrelas nota={os.avaliacao.nota} />
                {os.avaliacao.comentario && <p className="mt-1 text-zinc-700">{os.avaliacao.comentario}</p>}
              </div>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Linha do tempo</Subtitulo>
            <ul className="space-y-1 text-xs text-zinc-600">
              <li>Criada: {new Date(os.criado_em).toLocaleString("pt-BR")}</li>
              {os.confirmado_em && <li>Confirmada: {new Date(os.confirmado_em).toLocaleString("pt-BR")}</li>}
              <li>Última atualização: {new Date(os.atualizado_em).toLocaleString("pt-BR")}</li>
              <li>Origem: {os.origem === "qr" ? "QR code da oficina (5%)" : "App (10%)"}</li>
            </ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
