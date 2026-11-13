import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  acionarGarantia,
  avaliarServico,
  cancelarOS,
  registrarVistoriaChegada,
  responderOrcamento,
  responderRetificacao,
  responderSaida,
  trocarLinhaPeca,
} from "@/actions/cliente";
import { obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, dataHoraBr, formatarHoras, horasEntre } from "@/lib/orcamento";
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
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);
  const temGarantia = os.status === "concluida" && os.itens.some((i) => i.garantia_meses > 0) && os.tipo !== "garantia";

  return (
    <>
      <Titulo
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <Link href={`/cliente/prestadores/${os.prestador.id}`} className="text-primaria hover:underline">{os.prestador.nome}</Link>
            · {os.veiculo.marca} {os.veiculo.modelo} ({os.veiculo.placa}) · {dataBr(os.data_agendada)}
            <Etiqueta>{TIPO_OS_LABEL[os.tipo]}</Etiqueta>
            <EtiquetaStatus status={os.status} />
          </span>
        }
      >
        OS #{os.id} · {os.servico?.nome ?? os.descricao.slice(0, 50)}
      </Titulo>
      {sp.criada && <Aviso tipo="sucesso">Solicitação enviada! O prestador tem alguns minutos para confirmar. Nenhum pagamento foi feito ainda.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {os.os_original_id && <Aviso tipo="info">OS de garantia ligada à <Link href={`/cliente/os/${os.os_original_id}`} className="underline">OS #{os.os_original_id}</Link>. Sem cobrança.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {os.descricao && (
            <Cartao>
              <Subtitulo>Sua descrição</Subtitulo>
              <p className="text-sm text-texto">{os.descricao}</p>
            </Cartao>
          )}

          {os.status === "recusada" && (
            <Aviso tipo="erro">
              O prestador recusou o pedido. Motivo: {os.motivo_recusa ? MOTIVO_RECUSA_LABEL[os.motivo_recusa].split(" (")[0] : "não informado"}.
              {os.observacao_prestador && ` Justificativa: ${os.observacao_prestador}`}
              <Link href="/cliente/buscar" className="ml-2 underline">Buscar outro prestador</Link>
            </Aviso>
          )}

          {os.status === "retificacao_pendente" && (
            <Aviso tipo="info">
              A oficina pediu uma retificação com prova. Veja os itens destacados e aprove a diferença ou recuse. Se recusar, você leva o carro sem pagar e o valor retido volta.
            </Aviso>
          )}

          {os.status === "pronta" && (
            <Aviso tipo="sucesso">
              Serviço pronto! Veja as fotos e a vistoria de saída. Aprove para liberar o pagamento ou registre uma avaria. Sem resposta em 24 h, vale o aceite tácito.
            </Aviso>
          )}

          {os.itens.length > 0 && (
            <Cartao>
              <Subtitulo>Orçamento</Subtitulo>
              <TabelaOrcamento
                itens={os.itens}
                valorHora={os.prestador.valor_hora}
                origem={os.origem}
                desconto={os.desconto}
                acaoItem={
                  podeTrocarLinha
                    ? (item) =>
                        item.tipo === "peca" && item.familia ? (
                          <form action={trocarLinhaPeca} className="flex items-center gap-1">
                            <input type="hidden" name="os_id" value={os.id} />
                            <input type="hidden" name="item_id" value={item.id} />
                            <SeletorLinha valor={item.linha ?? "primeira"} compacto />
                            <button className="text-xs text-primaria hover:underline">trocar</button>
                          </form>
                        ) : null
                    : undefined
                }
              />
              {podeTrocarLinha && (
                <form action={trocarLinhaPeca} className="mt-4 rounded-lg border border-borda p-3">
                  <input type="hidden" name="os_id" value={os.id} />
                  <p className="mb-2 text-sm font-medium">Trocar a linha de todas as peças</p>
                  <SeletorLinha valor={os.linha_peca} />
                  <Botao variante="secundario" className="mt-2">Aplicar a todas</Botao>
                  <p className="mt-1 text-xs text-texto-suave">Só aparecem linhas com estoque na autopeça parceira. Depois de aprovada, trocar exige nova aprovação.</p>
                </form>
              )}
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Vistorias (lado a lado)</Subtitulo>
            <VistoriasLadoALado vistorias={os.vistorias} />
          </Cartao>

          {os.observacao_prestador && os.status !== "recusada" && (
            <Cartao>
              <Subtitulo>Observações do prestador</Subtitulo>
              <p className="text-sm text-texto">{os.observacao_prestador}</p>
            </Cartao>
          )}

          {os.disputas.length > 0 && (
            <Cartao>
              <Subtitulo>Disputas</Subtitulo>
              <ul className="space-y-2 text-sm">
                {os.disputas.map((d) => (
                  <li key={d.id} className="rounded-lg bg-superficie-2 p-2">
                    <div className="flex justify-between"><span className="font-medium">{d.tipo.replace("_", " ")}</span><Etiqueta cor={d.status === "aberta" ? "amber" : "green"}>{d.status}</Etiqueta></div>
                    <div className="text-xs text-texto-suave">{d.descricao}</div>
                    {d.decisao && <div className="mt-1 text-xs">Decisão do administrador: {d.decisao}</div>}
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Ações</Subtitulo>
            {os.status === "solicitada" && <p className="mb-3 text-sm text-texto-suave">Aguardando o mecânico confirmar peças e serviço.</p>}
            {os.status === "confirmada" && (
              <p className="mb-3 text-sm text-texto-suave">
                Confirmado! {os.tipo === "avaliacao_presencial" ? "Leve o carro para a avaliação gratuita; a oficina lança o orçamento na OS." : "A oficina fará o diagnóstico e envia o orçamento."}
              </p>
            )}
            {os.status === "orcamento_enviado" && (
              <form action={responderOrcamento} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <p className="mb-2 text-sm text-texto-suave">Revise o orçamento. Ao aprovar, o serviço fica agendado.</p>
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar orçamento</Botao>
                <Botao name="decisao" value="recusar" variante="secundario" className="w-full">Recusar orçamento</Botao>
                {os.tipo === "corretiva" && <p className="text-xs text-texto-suave">Em problemas graves, recusar cobra 2 h de diagnóstico.</p>}
              </form>
            )}
            {os.status === "orcamento_aprovado" && <p className="mb-3 text-sm text-texto-suave">Tudo certo. Leve o carro na data marcada. Na entrada, o pagamento é retido e as peças são pedidas.</p>}
            {os.status === "orcamento_recusado" && <p className="mb-3 text-sm text-texto-suave">Você recusou o orçamento. O prestador pode enviar uma nova proposta.</p>}
            {os.status === "em_andamento" && (
              <p className="text-sm text-texto-suave">
                Serviço em andamento na oficina.{os.funcionario && ` Mecânico: ${os.funcionario.nome}.`}
                {os.cronometro_inicio && ` Em execução há ${formatarHoras(horasEntre(os.cronometro_inicio, os.cronometro_fim))}.`}
              </p>
            )}
            {os.status === "retificacao_pendente" && (
              <form action={responderRetificacao} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar a diferença</Botao>
                <Botao name="decisao" value="recusar" variante="perigo" className="w-full">Recusar e retirar o carro</Botao>
              </form>
            )}
            {os.status === "pronta" && (
              <form action={responderSaida} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Botao name="decisao" value="aprovar" variante="sucesso" className="w-full">Aprovar vistoria de saída e liberar pagamento</Botao>
                <Campo rotulo="Ou registre uma avaria"><input name="avaria" className={classeInput} placeholder="Ex.: risco novo na porta esquerda" /></Campo>
                <Botao name="decisao" value="avaria" variante="perigo" className="w-full">Registrar avaria (abre disputa)</Botao>
              </form>
            )}
            {os.status === "cancelada" && <p className="text-sm text-texto-suave">Pedido cancelado.</p>}
            {podeCancelar && (
              <form action={cancelarOS} className="mt-3">
                <input type="hidden" name="os_id" value={os.id} />
                <Botao variante="secundario" className="w-full">Cancelar sem custo</Botao>
              </form>
            )}
            {os.status === "concluida" && !os.avaliacao && (
              <form action={avaliarServico} className="space-y-3">
                <input type="hidden" name="os_id" value={os.id} />
                <p className="text-sm text-texto-suave">Serviço concluído. Avalie de 1 a 5 em cada critério.</p>
                {[["nota_atendimento", "Atendimento"], ["nota_preco", "Preço"], ["nota_prazo", "Prazo"], ["nota_qualidade", "Qualidade"]].map(([n, r]) => (
                  <Campo key={n} rotulo={r}>
                    <select name={n} className={classeInput} defaultValue="5">
                      {[5, 4, 3, 2, 1].map((v) => <option key={v} value={v}>{"★".repeat(v)} ({v})</option>)}
                    </select>
                  </Campo>
                ))}
                <Campo rotulo="Comentário"><textarea name="comentario" rows={2} className={classeInput} /></Campo>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fotos" className="h-4 w-4" /> Anexar fotos (simulado)</label>
                <Botao className="w-full">Enviar avaliação</Botao>
              </form>
            )}
            {os.status === "concluida" && os.avaliacao && (
              <div className="text-sm">
                <p className="mb-1 text-texto-suave">Sua avaliação:</p>
                <Estrelas nota={os.avaliacao.nota} />
                <div className="text-xs text-texto-suave">Atendimento {os.avaliacao.nota_atendimento} · Preço {os.avaliacao.nota_preco} · Prazo {os.avaliacao.nota_prazo} · Qualidade {os.avaliacao.nota_qualidade}</div>
                {os.avaliacao.comentario && <p className="mt-1 text-texto">{os.avaliacao.comentario}</p>}
                {os.avaliacao.resposta_prestador && <p className="mt-1 rounded bg-superficie-2 p-2 text-xs">Resposta: {os.avaliacao.resposta_prestador}</p>}
              </div>
            )}
          </Cartao>

          {temGarantia && (
            <Cartao>
              <Subtitulo>Acionar garantia</Subtitulo>
              <p className="mb-2 text-xs text-texto-suave">Peças e instalação com garantia registrada. Abre uma OS de garantia ligada a esta, sem cobrança.</p>
              <form action={acionarGarantia} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Campo rotulo="O que aconteceu?"><input name="descricao" required className={classeInput} /></Campo>
                <Campo rotulo="Levar o carro em"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                <Botao variante="secundario" className="w-full">Abrir OS de garantia</Botao>
              </form>
            </Cartao>
          )}

          {podeVistoriaChegada && (
            <Cartao>
              <Subtitulo>Vistoria de chegada</Subtitulo>
              <p className="mb-2 text-xs text-texto-suave">Faça ao chegar na oficina. Fica registrada ao lado da vistoria do mecânico.</p>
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
            <p className="mt-1 text-xs text-texto-suave">Mercado Pago com retenção; o app só instrui a liberação. Peças pagas direto à autopeça.</p>
          </Cartao>

          <Cartao>
            <Subtitulo>Linha do tempo</Subtitulo>
            <ul className="space-y-1 text-xs text-texto-suave">
              <li>Criada: {dataHoraBr(os.criado_em)}</li>
              {os.confirmado_em && <li>Confirmada pelo mecânico: {dataHoraBr(os.confirmado_em)}</li>}
              {os.entrada_em && <li>Entrada do veículo: {dataHoraBr(os.entrada_em)}</li>}
              {os.prazo_entrega && <li>Prazo informado pela oficina: {dataBr(os.prazo_entrega)}</li>}
              {os.cronometro_inicio && <li>Serviço iniciado: {dataHoraBr(os.cronometro_inicio)}</li>}
              {os.cronometro_fim && <li>Serviço terminado: {dataHoraBr(os.cronometro_fim)}</li>}
              <li>Última atualização: {dataHoraBr(os.atualizado_em)}</li>
              <li>Origem: {os.origem === "qr" ? "Cliente trazido pela oficina (taxa menor)" : "App"}</li>
            </ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
