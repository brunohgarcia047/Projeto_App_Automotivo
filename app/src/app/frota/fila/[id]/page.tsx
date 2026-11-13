import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  concluirTarefaAction,
  encaminharTarefaAction,
  encomendarPecaAction,
  iniciarTarefaAction,
  usarPecaAction,
} from "@/actions/frota";
import { listarParceiros, listarTarefasDoVeiculo, obterTarefa, prontuarioVeiculo, listarEstoque, vinculoAtual } from "@/lib/frota";
import { listarPecas } from "@/lib/repo";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, dataHoraBr, formatarHoras, horasEntre, moeda } from "@/lib/orcamento";
import { LINHAS_PECA } from "@/lib/tipos";
import { STATUS_TAREFA_LABEL, STATUS_VEICULO_COR, STATUS_VEICULO_LABEL, TIPO_TAREFA_LABEL } from "@/lib/frota-tipos";
import { encaminharLicitacaoAction } from "@/actions/frota-pm";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function TarefaPage(props: PageProps<"/frota/fila/[id]">) {
  const ctx = await exigirFrota({ modulo: "fila_mecanico", permissao: "oficina" });
  const { id } = await props.params;
  const sp = await props.searchParams;
  const t = obterTarefa(Number(id));
  if (!t) notFound();
  if (t.frotista_id !== ctx.frota.id) redirect("/frota/fila");
  const vin = vinculoAtual(t.veiculo_id);
  const historico = prontuarioVeiculo(t.veiculo_id).slice(0, 5);
  const outras = listarTarefasDoVeiculo(t.veiculo_id).filter((x) => x.id !== t.id && x.status !== "concluida");
  const estoque = ctx.frota.oficina_id ? listarEstoque(ctx.frota.oficina_id) : [];
  const parceiros = listarParceiros(ctx.frota.id).filter((p) => p.prestador);
  const pecas = listarPecas();
  const aberta = t.status !== "concluida";
  const baixos = estoque.filter((e) => e.quantidade <= e.minimo);

  return (
    <>
      <Titulo sub={`${t.veiculo.marca} ${t.veiculo.modelo} · ${t.veiculo.km_atual.toLocaleString("pt-BR")} km · ${TIPO_TAREFA_LABEL[t.tipo]} · origem: ${t.origem || "-"}`}>
        <span className="flex flex-wrap items-center gap-3">
          <Link href={`/frota/veiculos/${t.veiculo_id}`} className="text-primaria hover:underline">{t.veiculo.placa}</Link> · {t.titulo}
          <Etiqueta cor={STATUS_VEICULO_COR[t.veiculo.status]}>{STATUS_VEICULO_LABEL[t.veiculo.status]}</Etiqueta>
          <Etiqueta cor={t.status === "iniciada" ? "blue" : t.status === "concluida" ? "green" : "zinc"}>{STATUS_TAREFA_LABEL[t.status]}</Etiqueta>
        </span>
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.pedido && <Aviso tipo="sucesso">Peça encomendada direto, sem aprovação. O pedido aparece no financeiro do administrador, ligado ao carro e à tarefa.</Aviso>}
      {t.tipo === "pane" && <Aviso tipo="erro">CHAMADO DE PANE: localização GPS {t.lat.toFixed(4)}, {t.lng.toFixed(4)} · {dataHoraBr(t.criado_em)} · {t.solicitante}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Problema relatado</Subtitulo>
            <p className="text-sm text-texto">{t.descricao || "Sem descrição."}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-texto-suave">
              <span>Solicitante: {t.solicitante || "-"}</span>
              <span>Prazo: {t.prazo ? dataBr(t.prazo) : "sem prazo"}</span>
              {vin && <span>Com: {vin.pessoa_nome}</span>}
              {t.iniciado_em && <span>Iniciado: {dataHoraBr(t.iniciado_em)} ({formatarHoras(horasEntre(t.iniciado_em, t.concluido_em))})</span>}
            </div>
            {t.diagnostico && <p className="mt-2 rounded bg-superficie-2 p-2 text-sm">Diagnóstico: {t.diagnostico}</p>}
            {t.parceiro && <p className="mt-2 text-sm">Encaminhada para <span className="font-semibold">{t.parceiro.nome}</span>.</p>}
          </Cartao>

          <Cartao>
            <Subtitulo>Peças usadas e custos</Subtitulo>
            {t.pecas.length === 0 ? <p className="text-sm text-texto-suave">Nenhuma peça registrada.</p> : (
              <ul className="divide-y divide-borda text-sm">{t.pecas.map((p) => <li key={p.id} className="flex justify-between py-1"><span>{p.descricao}</span>{ctx.perm.financeiro && <span>{moeda(p.custo)}</span>}</li>)}</ul>
            )}
            {ctx.perm.financeiro && <div className="mt-2 text-xs text-texto-suave">Custo de peças {moeda(t.custo_pecas)} · mão de obra {moeda(t.custo_mao_obra)}</div>}
            {aberta && (
              <div className="mt-4 grid gap-4 border-t border-borda pt-3 md:grid-cols-2">
                <form action={usarPecaAction} className="space-y-2">
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <div className="text-sm font-semibold">Usar do estoque próprio</div>
                  <Campo rotulo="Item (granel em litros)">
                    <select name="estoque_id" className={classeInput}>
                      {estoque.map((e) => <option key={e.id} value={e.id}>{e.nome} ({e.quantidade} {e.unidade})</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Quantidade"><input name="quantidade" type="number" step="0.5" min={0.5} defaultValue={1} className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Descontar do estoque</Botao>
                  {baixos.length > 0 && <p className="text-xs text-amber-400">Estoque baixo: {baixos.map((b) => b.nome).join(", ")}.</p>}
                </form>
                <form action={encomendarPecaAction} className="space-y-2">
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <div className="text-sm font-semibold">Encomendar ao lojista (sem aprovação)</div>
                  <Campo rotulo="Peça">
                    <select name="peca_id" className={classeInput}>
                      {pecas.map((p) => <option key={p.id} value={p.id}>{p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome}) {moeda(p.preco)}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Quantidade"><input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Encomendar</Botao>
                </form>
              </div>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Histórico do carro</Subtitulo>
            {historico.length === 0 ? <p className="text-sm text-texto-suave">Sem manutenções concluídas.</p> : (
              <ul className="divide-y divide-borda text-sm">{historico.map((h) => <li key={h.tarefa.id} className="flex justify-between py-1"><span>{h.tarefa.titulo}</span><span className="text-xs text-texto-suave">{dataBr(h.tarefa.concluido_em ?? "")} · {h.diasParado} dia(s) parado</span></li>)}</ul>
            )}
            {outras.length > 0 && <p className="mt-2 text-xs text-amber-400">Outras tarefas abertas neste carro: {outras.map((o) => o.titulo).join("; ")}.</p>}
          </Cartao>
        </div>

        <div className="space-y-6">
          {aberta && (
            <Cartao>
              <Subtitulo>Ações</Subtitulo>
              {t.status !== "iniciada" && (
                <form action={iniciarTarefaAction}>
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <Botao variante="sucesso" className="w-full py-3 text-base">▶ Iniciado</Botao>
                </form>
              )}
              <form action={concluirTarefaAction} className="mt-3 space-y-2">
                <input type="hidden" name="tarefa_id" value={t.id} />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="foto" className="h-4 w-4" /> Foto anexada (obrigatória)</label>
                {ctx.perm.financeiro && <Campo rotulo="Custo da mão de obra (R$)"><input name="custo_mao_obra" type="number" step="0.01" defaultValue={0} className={classeInput} /></Campo>}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="troca_oleo" className="h-4 w-4" /> Foi troca de óleo (zera o aviso)</label>
                <Campo rotulo="Observação"><input name="observacao" className={classeInput} /></Campo>
                <Botao variante="primario" className="w-full py-3 text-base">✔ Concluído (com foto)</Botao>
                <p className="text-xs text-texto-suave">O status do veículo muda sozinho: volta a Com usuário se há vínculo, senão a Disponível.</p>
              </form>
            </Cartao>
          )}
          {aberta && ctx.modulos.includes("turno") && (
            <Cartao>
              <Subtitulo>Encaminhar para a licitação</Subtitulo>
              <p className="mb-2 text-xs text-texto-suave">Gera o diagnóstico completo (fotos, vídeo e lista de peças) para lançar no sistema de licitação. A viatura fica aguardando liberação. O app não substitui a licitação.</p>
              <form action={encaminharLicitacaoAction} className="space-y-2">
                <input type="hidden" name="tarefa_id" value={t.id} />
                <Campo rotulo="Diagnóstico"><textarea name="diagnostico" rows={3} required defaultValue={t.diagnostico} className={classeInput} /></Campo>
                <Campo rotulo="Lista de peças (uma por linha)"><textarea name="pecas" rows={3} className={classeInput} placeholder="Ex.: kit de solenoides (uma peça por linha)" /></Campo>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fotos" defaultChecked className="h-4 w-4" /> Fotos anexadas</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="video" className="h-4 w-4" /> Vídeo anexado</label>
                <Botao variante="secundario" className="w-full">Gerar diagnóstico e encaminhar</Botao>
              </form>
              {t.diagnostico && t.status === "encaminhada" && <Link href={`/frota/diagnostico/${t.id}`} className="mt-2 block text-sm text-primaria underline">Ver diagnóstico para a licitação</Link>}
            </Cartao>
          )}
          {aberta && parceiros.length > 0 && t.status !== "encaminhada" && (
            <Cartao>
              <Subtitulo>Encaminhar</Subtitulo>
              <form action={encaminharTarefaAction} className="space-y-2">
                <input type="hidden" name="tarefa_id" value={t.id} />
                <Campo rotulo="Oficina parceira">
                  <select name="prestador_id" className={classeInput}>{parceiros.map((p) => <option key={p.id} value={p.prestador!.id}>{p.prestador!.nome}</option>)}</select>
                </Campo>
                <Botao variante="secundario" className="w-full">Encaminhar serviço</Botao>
              </form>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}
