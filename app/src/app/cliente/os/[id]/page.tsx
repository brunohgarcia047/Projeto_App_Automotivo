import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  avaliarServico,
  cancelarOS,
  registrarVistoriaChegada,
  responderOrcamento,
  responderRetificacao,
  trocarLinhaPeca,
} from "@/actions/cliente";
import { obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, dataHoraBr } from "@/lib/orcamento";
import { MOTIVO_RECUSA_LABEL, PAGAMENTO_LABEL, TIPO_OS_LABEL } from "@/lib/tipos";
import { TabelaOrcamento } from "@/components/Orcamento";
import { SeletorLinha } from "@/components/SeletorLinha";
import { ChecklistVistoria, VistoriasLadoALado } from "@/components/Vistorias";
import { Aviso, Botao, Campo, Cartao, Estrelas, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function OSClientePage(props: PageProps<"/cliente/os/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const os = obterOS(Number(id));
  if (!os) notFound();
  if (os.cliente_id !== s.id) redirect("/cliente");

  const podeTrocarLinha = ["solicitada", "orcamento_enviado"].includes(os.status) && os.itens.some((i) => i.tipo === "peca" && i.familia);
  const podeCancelar = ["solicitada", "confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado"].includes(os.status) && os.pagamento === "nenhum";
  const temChegada = os.vistorias.some((v) => v.tipo === "chegada_cliente");
  const podeVistoriaChegada = !temChegada && ["confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado"].includes(os.status);

  return (
    <>
      <Titulo
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/cliente/prestadores/${os.prestador.id}`} className="text-blue-700 hover:underline">
              {os.prestador.nome}
            </Link>
            · {os.veiculo.marca} {os.veiculo.modelo} ({os.veiculo.placa}) · {dataBr(os.data_agendada)}
            <Etiqueta>{TIPO_OS_LABEL[os.tipo]}</Etiqueta>
            <EtiquetaStatus status={os.status} />
          </span>
        }
      >
        OS #{os.id} · {os.servico?.nome ?? os.descricao.slice(0, 50)}
      </Titulo>
      {sp.criada && (
        <Aviso tipo="sucesso">
          Solicitação enviada! O prestador tem alguns minutos para confirmar. Nenhum pagamento foi feito ainda.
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

          {os.status === "retificacao_pendente" && (
            <Aviso tipo="info">
              A oficina pediu uma retificação da OS com prova. Veja os itens destacados no orçamento e aprove a diferença
              ou recuse. Se recusar, você leva o carro sem pagar e o valor retido volta inteiro.
            </Aviso>
          )}

          {os.itens.length > 0 && (
            <Cartao>
              <Subtitulo>Orçamento</Subtitulo>
              <TabelaOrcamento
                itens={os.itens}
                valorHora={os.prestador.valor_hora}
                origem={os.origem}
                acaoItem={
                  podeTrocarLinha
                    ? (item) =>
                        item.tipo === "peca" && item.familia ? (
                          <form action={trocarLinhaPeca} className="flex items-center gap-1">
                            <input type="hidden" name="os_id" value={os.id} />
                            <input type="hidden" name="item_id" value={item.id} />
                            <SeletorLinha valor={item.linha ?? "primeira"} compacto />
                            <button className="text-xs text-blue-700 hover:underline">trocar</button>
                          </form>
                        ) : null
                    : undefined
                }
              />
              {podeTrocarLinha && (
                <form action={trocarLinhaPeca} className="mt-4 rounded-lg border border-zinc-200 p-3">
                  <input type="hidden" name="os_id" value={os.id} />
                  <p className="mb-2 text-sm font-medium">Trocar a linha de todas as peças</p>
                  <SeletorLinha valor={os.linha_peca} />
                  <Botao variante="secundario" className="mt-2">Aplicar a todas</Botao>
                  <p className="mt-1 text-xs text-zinc-500">
                    Só aparecem linhas com estoque na autopeça parceira. Depois de aprovada, trocar exige nova aprovação.
                  </p>
                </form>
              )}
              <p className="mt-2 text-xs text-zinc-500">
                Itens com * têm explicação padrão do app e, quando houver, a explicação do mecânico.
              </p>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Vistorias (lado a lado)</Subtitulo>
            <VistoriasLadoALado vistorias={os.vistorias} />
          </Cartao>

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
            {os.status === "solicitada" && <p className="mb-3 text-sm text-zinc-600">Aguardando o mecânico confirmar peças e serviço.</p>}
            {os.status === "confirmada" && (
              <p className="mb-3 text-sm text-zinc-600">
                Confirmado! {os.tipo === "avaliacao_presencial" ? "Leve o carro para a avaliação gratuita; a oficina lança o orçamento na OS." : "A oficina fará o diagnóstico e envia o orçamento."}
              </p>
            )}
            {os.status === "orcamento_enviado" && (
              <form action={responderOrcamento} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <p className="mb-2 text-sm text-zinc-600">Revise o orçamento ao lado. Ao aprovar, o serviço fica agendado.</p>
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar orçamento</Botao>
                <Botao name="decisao" value="recusar" variante="secundario" className="w-full">Recusar orçamento</Botao>
              </form>
            )}
            {os.status === "orcamento_aprovado" && (
              <p className="mb-3 text-sm text-zinc-600">
                Tudo certo. Leve o carro na data marcada. Na entrada, o pagamento é retido e as peças são encomendadas.
              </p>
            )}
            {os.status === "orcamento_recusado" && (
              <p className="mb-3 text-sm text-zinc-600">Você recusou o orçamento. O prestador pode enviar uma nova proposta.</p>
            )}
            {os.status === "em_andamento" && <p className="text-sm text-zinc-600">Serviço em andamento na oficina.</p>}
            {os.status === "retificacao_pendente" && (
              <form action={responderRetificacao} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar a diferença</Botao>
                <Botao name="decisao" value="recusar" variante="perigo" className="w-full">Recusar e retirar o carro</Botao>
              </form>
            )}
            {os.status === "cancelada" && <p className="text-sm text-zinc-600">Pedido cancelado.</p>}
            {podeCancelar && (
              <form action={cancelarOS} className="mt-3">
                <input type="hidden" name="os_id" value={os.id} />
                <Botao variante="secundario" className="w-full">Cancelar sem custo</Botao>
              </form>
            )}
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

          {podeVistoriaChegada && (
            <Cartao>
              <Subtitulo>Vistoria de chegada</Subtitulo>
              <p className="mb-2 text-xs text-zinc-500">Faça ao chegar na oficina. Fica registrada ao lado da vistoria do mecânico.</p>
              <form action={registrarVistoriaChegada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <ChecklistVistoria kmPadrao={os.veiculo.km_atual} />
                <Botao variante="secundario" className="w-full">Registrar minha vistoria</Botao>
              </form>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Pagamento</Subtitulo>
            <p className="text-sm font-medium">{PAGAMENTO_LABEL[os.pagamento]}</p>
            <p className="mt-1 text-xs text-zinc-500">
              O app usa o recurso de retenção do gateway e só instrui a liberação. Peças são pagas direto à autopeça.
            </p>
          </Cartao>

          <Cartao>
            <Subtitulo>Linha do tempo</Subtitulo>
            <ul className="space-y-1 text-xs text-zinc-600">
              <li>Criada: {dataHoraBr(os.criado_em)}</li>
              {os.confirmado_em && <li>Confirmada pelo mecânico: {dataHoraBr(os.confirmado_em)}</li>}
              {os.entrada_em && <li>Entrada do veículo: {dataHoraBr(os.entrada_em)}</li>}
              {os.prazo_entrega && <li>Prazo informado pela oficina: {dataBr(os.prazo_entrega)}</li>}
              <li>Última atualização: {dataHoraBr(os.atualizado_em)}</li>
              <li>Origem: {os.origem === "qr" ? "QR code da oficina (5%)" : "App (10%)"}</li>
            </ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
