import { notFound, redirect } from "next/navigation";
import {
  abrirRetificacao,
  adicionarMaoDeObraOrcamento,
  adicionarPecaOrcamento,
  atribuirFuncionarioAction,
  concluirServico,
  confirmarOS,
  cronometro,
  enviarOrcamento,
  recusarOS,
  registrarEntrada,
  registrarFaltaCliente,
  escolherMotorOSAction,
  registrarDefeitoAction,
  sugerirCorrecaoAction,
  registrarVistoriaEntrada,
  removerItemOrcamento,
} from "@/actions/prestador";
import { listarFuncionarios, listarPecas, obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { defeitosDoModelo, encontrarModelos, vincularVeiculo } from "@/lib/referencia";
import { FichaReferencia, PadroesGerais, PontosAtencao } from "@/components/FichaReferencia";
import { dataBr, dataHoraBr, formatarHoras, horasEntre, moeda } from "@/lib/orcamento";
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
import { ChecklistVistoria, VistoriasLadoALado } from "@/components/Vistoria";
import { Aviso, Botao, Campo, Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function OSPrestadorPage(props: PageProps<"/prestador/os/[id]">) {
  const s = await exigirSessao("prestador");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const os = obterOS(Number(id));
  if (!os) notFound();
  const ref = vincularVeiculo(os.veiculo);
  const opcoesMotor = ref ? [] : encontrarModelos(os.veiculo.marca, os.veiculo.modelo, os.veiculo.ano);
  const defeitosModelo = defeitosDoModelo(os.veiculo.marca, os.veiculo.modelo);
  if (os.prestador_id !== s.id) redirect("/prestador");
  const pecas = listarPecas();
  const funcionarios = listarFuncionarios(s.id).filter((f) => f.ativo);
  const temEntradaMecanico = os.vistorias.some((v) => v.tipo === "entrada_mecanico");
  const podeEditarOrcamento = ["confirmada", "orcamento_recusado"].includes(os.status);
  const podeVistoriar = !temEntradaMecanico && ["confirmada", "orcamento_enviado", "orcamento_aprovado", "orcamento_recusado"].includes(os.status);
  const decorrido = horasEntre(os.cronometro_inicio, os.cronometro_fim);
  const padrao = os.servico?.tempo_padrao_h ?? 0;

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
      {!os.veiculo.documento_conferido && <Aviso tipo="info">Ano e versão não conferidos pelo cliente</Aviso>}
      {os.os_original_id && <Aviso tipo="info">Garantia da OS #{os.os_original_id}</Aviso>}
      {os.tipo === "emergencia" && <Aviso tipo="info">Emergência</Aviso>}
      {sp.sugestao && <Aviso tipo="sucesso">Sugestão enviada ao administrador</Aviso>}
      {sp.defeito && <Aviso tipo="sucesso">Defeito registrado, em análise</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {ref ? (
            <FichaReferencia modeloId={ref.id} perfil="prestador" titulo="Ficha do veículo">
              {(campo, valor) => (
                <details className="mt-1 text-xs">
                  <summary className="cursor-pointer text-primaria">Sugerir correção</summary>
                  <form action={sugerirCorrecaoAction} className="mt-1 grid gap-1 sm:grid-cols-4">
                    <input type="hidden" name="os_id" value={os.id} /><input type="hidden" name="campo" value={campo} />
                    <input name="valor" placeholder="Valor certo" defaultValue={valor} className={classeInput} />
                    <input name="motivo" placeholder="Motivo" className={classeInput} />
                    <input name="prova" required placeholder="Prova: foto do manual, etiqueta ou peça" className={classeInput} />
                    <Botao variante="secundario">Enviar</Botao>
                  </form>
                </details>
              )}
            </FichaReferencia>
          ) : opcoesMotor.length > 1 ? (
            <Cartao>
              <Subtitulo>Motor do carro</Subtitulo>
              <form action={escolherMotorOSAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="os_id" value={os.id} />
                <select name="ref_modelo_id" className={classeInput}>{opcoesMotor.map((m) => <option key={m.id} value={m.id}>{m.geracao} · motor {m.motor}</option>)}</select>
                <Botao variante="secundario">Confirmar</Botao>
              </form>
            </Cartao>
          ) : <PadroesGerais />}
          {defeitosModelo.length > 0 && <PontosAtencao defeitos={defeitosModelo} linkOrcamento={false} aviso="Defeitos conhecidos deste modelo, para o diagnóstico. São relatos do modelo, não deste carro." />}
          <Cartao>
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Registrar defeito visto neste carro</summary>
              <form action={registrarDefeitoAction} className="mt-2 grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Campo rotulo="Defeito"><input name="defeito" required className={classeInput} /></Campo>
                <Campo rotulo="Gravidade"><select name="gravidade" className={classeInput} defaultValue="media"><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select></Campo>
                <Campo rotulo="Sintoma"><input name="sintoma" className={classeInput} /></Campo>
                <Campo rotulo="O que verificar"><input name="verificar" className={classeInput} /></Campo>
                <div className="sm:col-span-2"><Botao variante="secundario">Registrar (entra em análise)</Botao></div>
              </form>
            </details>
          </Cartao>

          {os.descricao && (
            <Cartao>
              <Subtitulo>Relato do cliente</Subtitulo>
              <p className="text-sm text-texto">{os.descricao}</p>
            </Cartao>
          )}

          {os.status === "solicitada" && (
            <Cartao>
              <Subtitulo>Responder ao pedido</Subtitulo>
              <div className="flex flex-wrap gap-3">
                <form action={confirmarOS} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  {funcionarios.length > 0 && (
                    <Campo rotulo="Encaminhar para">
                      <select name="funcionario_id" className={classeInput} defaultValue="">
                        <option value="">Sem responsável</option>
                        {funcionarios.map((f) => <option key={f.id} value={f.id}>{f.nome} · {f.funcao}</option>)}
                      </select>
                    </Campo>
                  )}
                  <Botao variante="sucesso">{os.itens.length > 0 ? "Aceitar" : "Confirmar"}</Botao>
                </form>
              </div>
              <form action={recusarOS} className="mt-3 flex flex-wrap items-end gap-2 border-t border-borda pt-3">
                <input type="hidden" name="os_id" value={os.id} />
                <Campo rotulo="Motivo da recusa">
                  <select name="motivo" className={classeInput} required defaultValue="">
                    <option value="" disabled>Escolha...</option>
                    {(Object.keys(MOTIVO_RECUSA_LABEL) as MotivoRecusa[]).map((m) => <option key={m} value={m}>{MOTIVO_RECUSA_LABEL[m]}</option>)}
                  </select>
                </Campo>
                <div className="min-w-48 flex-1"><Campo rotulo="Justificativa (obrigatória para orçamento inconsistente)"><input name="justificativa" className={classeInput} /></Campo></div>
                <Botao variante="perigo">Recusar</Botao>
              </form>
            </Cartao>
          )}

          {(os.itens.length > 0 || podeEditarOrcamento) && (
            <Cartao>
              <Subtitulo>Orçamento</Subtitulo>
              {os.itens.length === 0 ? (
                <p className="text-sm text-texto-suave">Nenhum item</p>
              ) : (
                <TabelaOrcamento
                  itens={os.itens}
                  valorHora={os.prestador.valor_hora}
                  origem={os.origem}
                  desconto={os.desconto}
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
                  <Botao>Enviar orçamento</Botao>
                </form>
              )}
              {os.status === "orcamento_recusado" && <Aviso tipo="erro">Orçamento recusado</Aviso>}
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Vistorias (lado a lado)</Subtitulo>
            <VistoriasLadoALado vistorias={os.vistorias} />
          </Cartao>

          {os.disputas.length > 0 && (
            <Cartao>
              <Subtitulo>Disputas</Subtitulo>
              <ul className="space-y-1 text-sm">
                {os.disputas.map((d) => (
                  <li key={d.id} className="rounded bg-superficie-2 p-2">
                    <span className="font-medium">{d.tipo.replace("_", " ")}</span> · {d.descricao} <Etiqueta cor={d.status === "aberta" ? "amber" : "green"}>{d.status}</Etiqueta>
                    {d.decisao && <div className="text-xs text-texto-suave">Decisão: {d.decisao}</div>}
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Pagamento, prazo e cronômetro</Subtitulo>
            <p className="text-sm font-medium">{PAGAMENTO_LABEL[os.pagamento]}</p>
            {os.entrada_em && <p className="text-xs text-texto-suave">Entrada: {dataHoraBr(os.entrada_em)}</p>}
            {os.prazo_entrega && <p className="text-xs text-texto-suave">Prazo prometido: {dataBr(os.prazo_entrega)}</p>}
            {os.status === "em_andamento" && (
              <form action={cronometro} className="mt-2 flex items-center gap-2">
                <input type="hidden" name="os_id" value={os.id} />
                {!os.cronometro_inicio ? (
                  <Botao name="acao" value="iniciar" variante="sucesso">Iniciar</Botao>
                ) : !os.cronometro_fim ? (
                  <Botao name="acao" value="parar" variante="secundario">Concluir</Botao>
                ) : null}
                {os.cronometro_inicio && (
                  <span className={`text-sm ${padrao > 0 && decorrido > padrao ? "text-red-600" : "text-texto"}`}>
                    {formatarHoras(decorrido)}{padrao > 0 ? ` / ${padrao} h padrão` : ""}
                  </span>
                )}
              </form>
            )}
          </Cartao>

          {funcionarios.length > 0 && !["concluida", "cancelada", "recusada"].includes(os.status) && (
            <Cartao>
              <Subtitulo>Responsável</Subtitulo>
              <form action={atribuirFuncionarioAction} className="flex items-end gap-2">
                <input type="hidden" name="os_id" value={os.id} />
                <div className="flex-1">
                  <Campo rotulo="Funcionário">
                    <select name="funcionario_id" className={classeInput} defaultValue={os.funcionario_id ?? ""}>
                      <option value="">Sem responsável</option>
                      {funcionarios.map((f) => <option key={f.id} value={f.id}>{f.nome} · {f.funcao}</option>)}
                    </select>
                  </Campo>
                </div>
                <Botao variante="secundario">Salvar</Botao>
              </form>
            </Cartao>
          )}

          {podeVistoriar && (
            <Cartao>
              <Subtitulo>Vistoria de entrada</Subtitulo>
              <form action={registrarVistoriaEntrada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <ChecklistVistoria kmPadrao={os.veiculo.km_atual} />
                <Botao variante="secundario" className="w-full">Registrar vistoria</Botao>
              </form>
            </Cartao>
          )}

          {["confirmada", "orcamento_enviado", "orcamento_aprovado"].includes(os.status) && os.tipo !== "emergencia" && os.data_agendada <= new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10) && (
            <Cartao>
              <Subtitulo>O cliente não apareceu?</Subtitulo>
              <form action={registrarFaltaCliente}>
                <input type="hidden" name="os_id" value={os.id} />
                <p className="mb-2 text-xs text-texto-suave">Passou o dia combinado e o carro não chegou. O pedido é cancelado e o valor retido volta ao cliente.</p>
                <Botao variante="secundario" className="w-full">Cliente faltou</Botao>
              </form>
            </Cartao>
          )}

          {os.status === "orcamento_aprovado" && (
            <Cartao>
              <Subtitulo>{os.tipo === "emergencia" ? "Iniciar atendimento" : "Registrar entrada"}</Subtitulo>
              <form action={registrarEntrada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <Campo rotulo="Prazo de entrega (dias)">
                  <input name="prazo_dias" type="number" min={1} defaultValue={os.servico ? Math.max(1, Math.ceil(os.servico.tempo_padrao_h / 8)) : 2} className={classeInput} />
                </Campo>
                <Botao className="w-full">{os.tipo === "emergencia" ? "Cheguei" : "Registrar entrada"}</Botao>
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
                    <select name="peca_id" className={classeInput}>
                      {pecas.map((p) => <option key={p.id} value={p.id}>{p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome}) - {moeda(p.preco)}</option>)}
                    </select>
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Qtd"><input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} /></Campo>
                    <Campo rotulo="Grupo">
                      <select name="grupo" className={classeInput}>
                        {(Object.keys(GRUPO_LABEL) as GrupoItem[]).map((g) => <option key={g} value={g}>{GRUPO_LABEL[g]}</option>)}
                      </select>
                    </Campo>
                  </div>
                  <Campo rotulo="O que a peça faz (texto padrão)"><input name="explicacao_padrao" className={classeInput} /></Campo>
                  <Campo rotulo="Por que falhou (explicação do mecânico, com evidência)"><input name="explicacao_mecanico" className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Adicionar peça</Botao>
                </form>
              </Cartao>
              <Cartao>
                <Subtitulo>Adicionar mão de obra</Subtitulo>
                <form action={adicionarMaoDeObraOrcamento} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Descrição"><input name="descricao" className={classeInput} /></Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Horas (tempo padrão)"><input name="horas" type="number" step="0.5" min={0.5} defaultValue={1} className={classeInput} /></Campo>
                    <Campo rotulo="Grupo">
                      <select name="grupo" className={classeInput}>
                        {(Object.keys(GRUPO_LABEL) as GrupoItem[]).map((g) => <option key={g} value={g}>{GRUPO_LABEL[g]}</option>)}
                      </select>
                    </Campo>
                  </div>
                  <Campo rotulo="Observação do mecânico"><input name="explicacao_mecanico" className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Adicionar mão de obra</Botao>
                </form>
                <p className="mt-2 text-xs text-texto-suave">Seu valor/hora: {moeda(os.prestador.valor_hora)}</p>
              </Cartao>
            </>
          )}

          {os.status === "orcamento_enviado" && <Cartao><p className="text-sm text-texto-suave">Aguardando o cliente</p></Cartao>}

          {os.status === "em_andamento" && (
            <>
              <Cartao>
                <Subtitulo>Retificar OS</Subtitulo>
                {os.funcionario && !os.funcionario.pode_aprovar_retificacao && <p className="mb-2 text-xs text-amber-700">{os.funcionario.nome} não tem permissão para retificar.</p>}
                <form action={abrirRetificacao} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Tipo">
                    <select name="tipo_retificacao" className={classeInput}>
                      {(Object.keys(TIPO_RETIFICACAO_LABEL) as TipoRetificacao[]).map((t) => <option key={t} value={t}>{TIPO_RETIFICACAO_LABEL[t]}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Peça a acrescentar (opcional)">
                    <select name="peca_id" className={classeInput} defaultValue="">
                      <option value="">Nenhuma</option>
                      {pecas.map((p) => <option key={p.id} value={p.id}>{p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome}) - {moeda(p.preco)}</option>)}
                    </select>
                  </Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Qtd"><input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} /></Campo>
                    <Campo rotulo="Horas extras"><input name="horas" type="number" step="0.5" min={0} defaultValue={0} className={classeInput} /></Campo>
                  </div>
                  <Campo rotulo="Descrição da mão de obra extra (se houver)"><input name="descricao" className={classeInput} /></Campo>
                  <Campo rotulo="Justificativa"><input name="justificativa" required className={classeInput} /></Campo>
                  <Campo rotulo="Prova"><input name="prova" required className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Enviar retificação</Botao>
                </form>
              </Cartao>
              <Cartao>
                <Subtitulo>Finalizar</Subtitulo>
                <form action={concluirServico} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="foto_depois" defaultChecked className="h-4 w-4" /> Foto da peça antes e depois</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="nota_fiscal" defaultChecked className="h-4 w-4" /> Notas fiscais das peças anexadas</label>
                  <Campo rotulo="Observações finais (vistoria de saída)"><textarea name="observacao" rows={3} className={classeInput} /></Campo>
                  <Botao variante="sucesso" className="w-full">Serviço pronto</Botao>
                </form>
              </Cartao>
            </>
          )}

          {os.status === "pronta" && <Cartao><p className="text-sm text-texto-suave">Aguardando aprovação da saída</p></Cartao>}
          {os.status === "retificacao_pendente" && <Cartao><p className="text-sm text-texto-suave">Retificação enviada</p></Cartao>}

          {["concluida", "recusada", "cancelada"].includes(os.status) && (
            <Cartao>
              <p className="text-sm text-texto-suave">
                OS encerrada.{os.motivo_recusa && ` Motivo: ${MOTIVO_RECUSA_LABEL[os.motivo_recusa].split(" (")[0]}.`}
              </p>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}
