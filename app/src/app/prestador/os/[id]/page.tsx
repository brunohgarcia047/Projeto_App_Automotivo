import { notFound, redirect } from "next/navigation";
import {
  abrirRetificacao,
  adicionarMaoDeObraOrcamento,
  adicionarPecaOrcamento,
  concluirServico,
  confirmarOS,
  enviarOrcamento,
  recusarOS,
  registrarEntrada,
  registrarVistoriaEntrada,
  removerItemOrcamento,
} from "@/actions/prestador";
import { listarPecas, obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { CONFIG_ORCAMENTO, dataBr, dataHoraBr, moeda } from "@/lib/orcamento";
import {
  GRUPO_LABEL,
  LINHAS_PECA,
  MOTIVO_RECUSA_LABEL,
  PAGAMENTO_LABEL,
  TIPO_OS_LABEL,
  TIPO_RETIFICACAO_LABEL,
  type GrupoItem,
  type MotivoRecusa,
  type TipoRetificacao,
} from "@/lib/tipos";
import { TabelaOrcamento } from "@/components/Orcamento";
import { ChecklistVistoria, VistoriasLadoALado } from "@/components/Vistorias";
import { Aviso, Botao, Campo, Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function OSPrestadorPage(props: PageProps<"/prestador/os/[id]">) {
  const s = await exigirSessao("prestador");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const os = obterOS(Number(id));
  if (!os) notFound();
  if (os.prestador_id !== s.id) redirect("/prestador");
  const pecas = listarPecas();
  const temEntradaMecanico = os.vistorias.some((v) => v.tipo === "entrada_mecanico");
  const podeEditarOrcamento = ["confirmada", "orcamento_recusado"].includes(os.status);
  const podeVistoriar = !temEntradaMecanico && ["confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado"].includes(os.status);

  const SeletorPeca = () => (
    <select name="peca_id" className={classeInput}>
      {pecas.map((p) => (
        <option key={p.id} value={p.id}>
          {p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome}) - {moeda(p.preco)}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <Titulo
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {os.cliente.nome} · {os.cliente.telefone} · {os.veiculo.marca} {os.veiculo.modelo} {os.veiculo.ano} ({os.veiculo.placa}) ·{" "}
            {os.veiculo.km_atual.toLocaleString("pt-BR")} km · {dataBr(os.data_agendada)}
            <Etiqueta>{TIPO_OS_LABEL[os.tipo]}</Etiqueta>
            <EtiquetaStatus status={os.status} />
          </span>
        }
      >
        OS #{os.id} · {os.servico?.nome ?? os.descricao.slice(0, 50)}
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {!os.veiculo.documento_conferido && (
        <Aviso tipo="info">
          O cliente ainda não conferiu ano e versão com o documento. Confira o chassi na entrada para evitar peça
          incompatível.
        </Aviso>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {os.descricao && (
            <Cartao>
              <Subtitulo>Relato do cliente</Subtitulo>
              <p className="text-sm text-zinc-700">{os.descricao}</p>
            </Cartao>
          )}

          {os.status === "solicitada" && (
            <Cartao>
              <Subtitulo>Responder ao pedido</Subtitulo>
              <p className="mb-3 text-sm text-zinc-600">
                {os.itens.length > 0
                  ? "Confira as peças e o serviço calculados pelo app. Confirmar aceita o orçamento e bloqueia a agenda."
                  : "Confirme para bloquear a agenda. O orçamento é montado depois do diagnóstico."}{" "}
                Se recusar, o motivo é obrigatório e aparece para o cliente.
              </p>
              <div className="flex flex-wrap gap-3">
                <form action={confirmarOS}>
                  <input type="hidden" name="os_id" value={os.id} />
                  <Botao variante="sucesso">{os.itens.length > 0 ? "Aceitar orçamento e agendar" : "Confirmar pedido"}</Botao>
                </form>
                <form action={recusarOS} className="flex gap-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <select name="motivo" className={classeInput} required defaultValue="">
                    <option value="" disabled>Motivo da recusa...</option>
                    {(Object.keys(MOTIVO_RECUSA_LABEL) as MotivoRecusa[]).map((m) => (
                      <option key={m} value={m}>{MOTIVO_RECUSA_LABEL[m]}</option>
                    ))}
                  </select>
                  <Botao variante="perigo">Recusar</Botao>
                </form>
              </div>
            </Cartao>
          )}

          {(os.itens.length > 0 || podeEditarOrcamento) && (
            <Cartao>
              <Subtitulo>Orçamento</Subtitulo>
              {os.itens.length === 0 ? (
                <p className="text-sm text-zinc-500">Nenhum item ainda. Adicione peças e mão de obra ao lado.</p>
              ) : (
                <TabelaOrcamento
                  itens={os.itens}
                  valorHora={os.prestador.valor_hora}
                  origem={os.origem}
                  acaoItem={
                    podeEditarOrcamento
                      ? (item) => (
                          <form action={removerItemOrcamento}>
                            <input type="hidden" name="os_id" value={os.id} />
                            <input type="hidden" name="item_id" value={item.id} />
                            <button className="text-xs text-red-600 hover:underline">remover</button>
                          </form>
                        )
                      : undefined
                  }
                />
              )}
              {podeEditarOrcamento && os.itens.length > 0 && (
                <form action={enviarOrcamento} className="mt-4">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Botao>Enviar orçamento ao cliente</Botao>
                </form>
              )}
              {os.status === "orcamento_recusado" && (
                <Aviso tipo="erro">O cliente recusou o orçamento. Ajuste os itens e envie novamente.</Aviso>
              )}
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Vistorias (lado a lado)</Subtitulo>
            <VistoriasLadoALado vistorias={os.vistorias} />
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Pagamento e prazo</Subtitulo>
            <p className="text-sm font-medium">{PAGAMENTO_LABEL[os.pagamento]}</p>
            {os.entrada_em && <p className="text-xs text-zinc-600">Entrada: {dataHoraBr(os.entrada_em)}</p>}
            {os.prazo_entrega && <p className="text-xs text-zinc-600">Prazo prometido: {dataBr(os.prazo_entrega)} (tolerância {CONFIG_ORCAMENTO.toleranciaAtrasoDias} dias)</p>}
            <p className="mt-1 text-xs text-zinc-500">Atraso pesa no ranking. Peças são pagas direto à autopeça.</p>
          </Cartao>

          {podeVistoriar && (
            <Cartao>
              <Subtitulo>Vistoria de entrada (mecânico)</Subtitulo>
              <form action={registrarVistoriaEntrada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <ChecklistVistoria kmPadrao={os.veiculo.km_atual} />
                <Botao variante="secundario" className="w-full">Registrar vistoria</Botao>
              </form>
            </Cartao>
          )}

          {os.status === "orcamento_aprovado" && (
            <Cartao>
              <Subtitulo>Registrar entrada do veículo</Subtitulo>
              <p className="mb-2 text-xs text-zinc-600">
                Só agora o pagamento é retido no gateway e as peças são encomendadas automaticamente na autopeça.
                {!temEntradaMecanico && " Faça a vistoria de entrada antes."}
              </p>
              <form action={registrarEntrada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Campo rotulo="Prazo de entrega (dias)" ajuda="Você define o prazo. Estourar prazo + tolerância pesa no ranking.">
                  <input name="prazo_dias" type="number" min={1} defaultValue={os.servico ? Math.max(1, Math.ceil(os.servico.tempo_padrao_h / 8)) : 2} className={classeInput} />
                </Campo>
                <Botao className="w-full">Carro entrou: reter pagamento e encomendar peças</Botao>
              </form>
            </Cartao>
          )}

          {podeEditarOrcamento && (
            <>
              <Cartao>
                <Subtitulo>Adicionar peça</Subtitulo>
                <form action={adicionarPecaOrcamento} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Peça (catálogo da autopeça parceira, só com estoque)">
                    <SeletorPeca />
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Qtd">
                      <input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} />
                    </Campo>
                    <Campo rotulo="Grupo">
                      <select name="grupo" className={classeInput}>
                        {(Object.keys(GRUPO_LABEL) as GrupoItem[]).map((g) => (
                          <option key={g} value={g}>{GRUPO_LABEL[g]}</option>
                        ))}
                      </select>
                    </Campo>
                  </div>
                  <Campo rotulo="O que a peça faz (texto padrão)">
                    <input name="explicacao_padrao" className={classeInput} placeholder="Ex.: as pastilhas pressionam o disco para frear" />
                  </Campo>
                  <Campo rotulo="Por que falhou (explicação do mecânico)">
                    <input name="explicacao_mecanico" className={classeInput} placeholder="Ex.: 2 mm restantes, abaixo do mínimo" />
                  </Campo>
                  <Botao variante="secundario" className="w-full">Adicionar peça</Botao>
                </form>
              </Cartao>

              <Cartao>
                <Subtitulo>Adicionar mão de obra</Subtitulo>
                <form action={adicionarMaoDeObraOrcamento} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Descrição">
                    <input name="descricao" className={classeInput} placeholder="Ex.: Troca de pastilhas" />
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Horas (tempo padrão)">
                      <input name="horas" type="number" step="0.5" min={0.5} defaultValue={1} className={classeInput} />
                    </Campo>
                    <Campo rotulo="Grupo">
                      <select name="grupo" className={classeInput}>
                        {(Object.keys(GRUPO_LABEL) as GrupoItem[]).map((g) => (
                          <option key={g} value={g}>{GRUPO_LABEL[g]}</option>
                        ))}
                      </select>
                    </Campo>
                  </div>
                  <Campo rotulo="Observação do mecânico">
                    <input name="explicacao_mecanico" className={classeInput} />
                  </Campo>
                  <Botao variante="secundario" className="w-full">Adicionar mão de obra</Botao>
                </form>
                <p className="mt-2 text-xs text-zinc-500">Seu valor/hora: {moeda(os.prestador.valor_hora)}</p>
              </Cartao>
            </>
          )}

          {os.status === "orcamento_enviado" && (
            <Cartao>
              <p className="text-sm text-zinc-600">Orçamento enviado. Aguardando aprovação do cliente.</p>
            </Cartao>
          )}

          {os.status === "em_andamento" && (
            <>
              <Cartao>
                <Subtitulo>Retificar a OS (com prova)</Subtitulo>
                <p className="mb-2 text-xs text-zinc-600">
                  Correção simples (peça incompatível, ano/versão errados): sem cobrança de diagnóstico; o cliente aprova a
                  diferença. Diagnóstico de verdade: entra o tempo padrão de {CONFIG_ORCAMENTO.horasDiagnostico} h.
                </p>
                <form action={abrirRetificacao} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Tipo">
                    <select name="tipo_retificacao" className={classeInput}>
                      {(Object.keys(TIPO_RETIFICACAO_LABEL) as TipoRetificacao[]).map((t) => (
                        <option key={t} value={t}>{TIPO_RETIFICACAO_LABEL[t]}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo rotulo="Peça a acrescentar (opcional)">
                    <select name="peca_id" className={classeInput} defaultValue="">
                      <option value="">Nenhuma</option>
                      {pecas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome}) - {moeda(p.preco)}
                        </option>
                      ))}
                    </select>
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Qtd">
                      <input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} />
                    </Campo>
                    <Campo rotulo="Horas extras">
                      <input name="horas" type="number" step="0.5" min={0} defaultValue={0} className={classeInput} />
                    </Campo>
                  </div>
                  <Campo rotulo="Descrição da mão de obra extra (se houver)">
                    <input name="descricao" className={classeInput} />
                  </Campo>
                  <Campo rotulo="Justificativa">
                    <input name="justificativa" required className={classeInput} placeholder="Ex.: peça do catálogo não serve na versão 2018" />
                  </Campo>
                  <Campo rotulo="Prova" ajuda="Foto da peça, do chassi ou do documento; nesta versão descreva.">
                    <input name="prova" required className={classeInput} placeholder="Ex.: foto do chassi anexada" />
                  </Campo>
                  <Botao variante="secundario" className="w-full">Enviar retificação ao cliente</Botao>
                </form>
              </Cartao>

              <Cartao>
                <Subtitulo>Concluir serviço</Subtitulo>
                <form action={concluirServico} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="foto_depois" defaultChecked className="h-4 w-4" />
                    Foto antes/depois registrada
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="nota_fiscal" defaultChecked className="h-4 w-4" />
                    Nota fiscal das peças anexada (marca e código conferem)
                  </label>
                  <Campo rotulo="Observações finais (vistoria de saída)">
                    <textarea name="observacao" rows={3} className={classeInput} placeholder="Ex.: recomendado trocar discos em 10 mil km" />
                  </Campo>
                  <Botao variante="sucesso" className="w-full">Concluir e liberar pagamento</Botao>
                </form>
                <p className="mt-2 text-xs text-zinc-500">O cliente tem 24 h para contestar a vistoria de saída.</p>
              </Cartao>
            </>
          )}

          {os.status === "retificacao_pendente" && (
            <Cartao>
              <p className="text-sm text-zinc-600">Retificação enviada. Aguardando o cliente aprovar a diferença.</p>
            </Cartao>
          )}

          {["concluida", "recusada", "cancelada"].includes(os.status) && (
            <Cartao>
              <p className="text-sm text-zinc-600">
                OS encerrada.
                {os.motivo_recusa && ` Motivo: ${MOTIVO_RECUSA_LABEL[os.motivo_recusa]}.`}
              </p>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}
