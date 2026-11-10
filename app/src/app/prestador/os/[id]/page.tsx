import { notFound, redirect } from "next/navigation";
import {
  adicionarMaoDeObraOrcamento,
  adicionarPecaOrcamento,
  concluirServico,
  confirmarOS,
  enviarOrcamento,
  iniciarServico,
  recusarOS,
  registrarVistoriaEntrada,
  removerItemOrcamento,
} from "@/actions/prestador";
import { listarPecas, listarVistorias, obterOS } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, moeda } from "@/lib/orcamento";
import { GRUPO_LABEL, MOTIVO_RECUSA_LABEL, type GrupoItem, type MotivoRecusa } from "@/lib/tipos";
import { TabelaOrcamento } from "@/components/Orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

const ITENS_CHECKLIST: [string, string][] = [
  ["pintura_ok", "Pintura sem riscos novos"],
  ["pneus_ok", "Pneus OK"],
  ["vidros_ok", "Vidros OK"],
  ["luzes_ok", "Luzes OK"],
  ["interior_ok", "Interior OK"],
  ["sem_avarias", "Sem avarias aparentes"],
];

export default async function OSPrestadorPage(props: PageProps<"/prestador/os/[id]">) {
  const s = await exigirSessao("prestador");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const os = obterOS(Number(id));
  if (!os) notFound();
  if (os.prestador_id !== s.id) redirect("/prestador");
  const pecas = listarPecas();
  const vistorias = listarVistorias(os.veiculo_id).filter((v) => v.os_id === os.id);
  const temEntrada = vistorias.some((v) => v.tipo === "entrada");
  const podeEditarOrcamento = ["confirmada", "orcamento_recusado"].includes(os.status);

  return (
    <>
      <Titulo
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {os.cliente.nome} · {os.cliente.telefone} · {os.veiculo.marca} {os.veiculo.modelo} ({os.veiculo.placa}) ·{" "}
            {os.veiculo.km_atual.toLocaleString("pt-BR")} km · {dataBr(os.data_agendada)}
            <Etiqueta>{os.tipo}</Etiqueta>
            <EtiquetaStatus status={os.status} />
          </span>
        }
      >
        OS #{os.id} · {os.servico?.nome ?? "Diagnóstico"}
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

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
                Confirme para bloquear a agenda. Se recusar, o motivo é obrigatório e aparece para o cliente.
              </p>
              <div className="flex flex-wrap gap-3">
                <form action={confirmarOS}>
                  <input type="hidden" name="os_id" value={os.id} />
                  <Botao variante="sucesso">Confirmar pedido</Botao>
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

          {vistorias.length > 0 && (
            <Cartao>
              <Subtitulo>Vistorias desta OS</Subtitulo>
              <ul className="text-sm">
                {vistorias.map((v) => (
                  <li key={v.id} className="py-1">
                    <span className="font-medium capitalize">{v.tipo}</span> · {dataBr(v.data)}
                    {v.observacoes && <span className="text-zinc-600"> · {v.observacoes}</span>}
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>

        <div className="space-y-6">
          {os.status === "confirmada" && !temEntrada && (
            <Cartao>
              <Subtitulo>Vistoria de entrada</Subtitulo>
              <form action={registrarVistoriaEntrada} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                {ITENS_CHECKLIST.map(([nome, rotulo]) => (
                  <label key={nome} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name={nome} defaultChecked className="h-4 w-4" />
                    {rotulo}
                  </label>
                ))}
                <Campo rotulo="Km no painel">
                  <input name="km" type="number" defaultValue={os.veiculo.km_atual} className={classeInput} />
                </Campo>
                <Campo rotulo="Observações">
                  <textarea name="observacoes" rows={2} className={classeInput} />
                </Campo>
                <Botao variante="secundario" className="w-full">Registrar vistoria</Botao>
              </form>
            </Cartao>
          )}

          {podeEditarOrcamento && (
            <>
              <Cartao>
                <Subtitulo>Adicionar peça</Subtitulo>
                <form action={adicionarPecaOrcamento} className="space-y-2">
                  <input type="hidden" name="os_id" value={os.id} />
                  <Campo rotulo="Peça (catálogo da autopeça)">
                    <select name="peca_id" className={classeInput}>
                      {pecas.map((p) => (
                        <option key={p.id} value={p.id}>{p.nome} - {moeda(p.preco)}</option>
                      ))}
                    </select>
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

          {os.status === "orcamento_aprovado" && (
            <Cartao>
              <Subtitulo>Iniciar serviço</Subtitulo>
              <p className="mb-3 text-sm text-zinc-600">O cliente aprovou. O cronômetro interno começa agora.</p>
              <form action={iniciarServico}>
                <input type="hidden" name="os_id" value={os.id} />
                <Botao className="w-full">Iniciar serviço</Botao>
              </form>
            </Cartao>
          )}

          {os.status === "em_andamento" && (
            <Cartao>
              <Subtitulo>Concluir serviço</Subtitulo>
              <form action={concluirServico} className="space-y-2">
                <input type="hidden" name="os_id" value={os.id} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="foto_depois" defaultChecked className="h-4 w-4" />
                  Foto antes/depois registrada
                </label>
                <Campo rotulo="Observações finais (vistoria de saída)">
                  <textarea name="observacao" rows={3} className={classeInput} placeholder="Ex.: recomendado trocar discos em 10 mil km" />
                </Campo>
                <Botao variante="sucesso" className="w-full">Concluir e liberar veículo</Botao>
              </form>
              <p className="mt-2 text-xs text-zinc-500">O cliente tem 24 h para contestar a vistoria de saída.</p>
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
