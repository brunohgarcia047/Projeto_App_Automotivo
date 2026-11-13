import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  alterarStatusVeiculo,
  criarVinculoAction,
  decidirContestacaoAction,
  encerrarVinculoAction,
  posicaoUsuarioVistoria,
  registrarKmFrotaAction,
  registrarVistoriaVinculo,
} from "@/actions/frota";
import {
  custoTotalVeiculo,
  listarContestacoes,
  listarDocumentos,
  listarEventosStatus,
  listarKmFrota,
  listarVinculos,
  listarVistoriasFrota,
  mediaKmDia,
  obterVeiculoFrota,
  parRetiradaDevolucao,
  previsoesVeiculo,
  prontuarioVeiculo,
  vinculoAtual,
} from "@/lib/frota";
import { listarPoliciais } from "@/lib/frota-pm";
import { listarClientes } from "@/lib/repo";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, dataHoraBr, moeda } from "@/lib/orcamento";
import { STATUS_VEICULO_COR, STATUS_VEICULO_LABEL, TIPO_TAREFA_LABEL, TIPO_VINCULO_LABEL, TIPO_VISTORIA_FROTA_LABEL, type TipoVinculo } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";
import { ChecklistFrota, ParVistoriasFrota } from "@/components/VistoriaFrota";

export default async function VeiculoFrotaPage(props: PageProps<"/frota/veiculos/[id]">) {
  const ctx = await exigirFrota({ modulo: "inventario" });
  const { id } = await props.params;
  const sp = await props.searchParams;
  const v = obterVeiculoFrota(Number(id));
  if (!v) notFound();
  if (v.frotista_id !== ctx.frota.id) redirect("/frota/veiculos");
  const gestao = ctx.perm.gestao;
  const vin = vinculoAtual(v.id);
  const vinculos = listarVinculos(v.id);
  const eventos = listarEventosStatus(v.id).slice(0, 10);
  const vistorias = listarVistoriasFrota(v.id);
  const par = vin ? parRetiradaDevolucao(vin.id) : (() => {
    const ultimo = vinculos[0];
    return ultimo ? parRetiradaDevolucao(ultimo.id) : {};
  })();
  const contest = par.devolucao ? listarContestacoes(par.devolucao.id) : [];
  const prontuario = prontuarioVeiculo(v.id);
  const custo = custoTotalVeiculo(v.id);
  const previsoes = previsoesVeiculo(v, ctx.frota);
  const media = mediaKmDia(v.id);
  const kms = listarKmFrota(v.id).slice(0, 6);
  const docs = listarDocumentos("veiculo", v.id);
  const clientes = listarClientes();
  const policiais = ctx.modulos.includes("turno") ? listarPoliciais(ctx.frota.id).filter((p) => p.ativo) : [];

  return (
    <>
      <Titulo sub={`${v.marca} ${v.ano || ""} · RENAVAM ${v.renavam || "-"} · ${v.km_atual.toLocaleString("pt-BR")} km${media ? ` · média ${media} km/dia` : ""}${v.qr_codigo ? ` · QR ${v.qr_codigo}` : ""}`}>
        <span className="flex flex-wrap items-center gap-3">
          {v.placa} · {v.modelo}
          <Etiqueta cor={STATUS_VEICULO_COR[v.status]}>{STATUS_VEICULO_LABEL[v.status]}</Etiqueta>
        </span>
      </Titulo>
      {sp.novo && <Aviso tipo="sucesso">Veículo cadastrado com vistoria de entrada.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {v.status_motivo && (v.status === "bloqueado" || v.status === "aguardando_liberacao") && (
        <div className="mb-4 rounded-xl border-2 border-red-500 bg-red-500/10 p-4 text-sm">
          <div className="text-lg font-bold text-red-400">{v.status === "bloqueado" ? "VEÍCULO BLOQUEADO" : "AGUARDANDO LIBERAÇÃO"}</div>
          <div className="text-texto">{v.status_motivo}</div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Vínculo atual e histórico</Subtitulo>
            {vin ? (
              <div className="mb-3 rounded-lg bg-superficie-2 p-3 text-sm">
                <div className="font-semibold">{vin.pessoa_nome} <Etiqueta>{TIPO_VINCULO_LABEL[vin.tipo]}</Etiqueta> {vin.confirmado === 1 ? <Etiqueta cor="green">retirada confirmada</Etiqueta> : <Etiqueta cor="amber">retirada não confirmada</Etiqueta>}</div>
                <div className="text-xs text-texto-suave">Desde {dataHoraBr(vin.inicio)} · criado por {vin.criado_por}{vin.contrato_id ? ` · contrato #${vin.contrato_id}` : ""}</div>
                {gestao && (
                  <form action={encerrarVinculoAction} className="mt-2">
                    <input type="hidden" name="veiculo_id" value={v.id} />
                    <input type="hidden" name="vinculo_id" value={vin.id} />
                    <Botao variante="secundario">Encerrar vínculo (volta a Disponível)</Botao>
                  </form>
                )}
              </div>
            ) : (
              <p className="mb-3 text-sm text-texto-suave">Sem vínculo no momento.</p>
            )}
            <ul className="divide-y divide-borda text-xs">
              {vinculos.slice(0, 8).map((x) => (
                <li key={x.id} className="flex justify-between py-1"><span>{x.pessoa_nome} · {TIPO_VINCULO_LABEL[x.tipo]}</span><span className="text-texto-suave">{dataHoraBr(x.inicio)} até {x.fim ? dataHoraBr(x.fim) : "agora"}</span></li>
              ))}
            </ul>
            {gestao && (
              <form action={criarVinculoAction} className="mt-4 grid gap-2 border-t border-borda pt-3 sm:grid-cols-4">
                <input type="hidden" name="veiculo_id" value={v.id} />
                <Campo rotulo="Tipo">
                  <select name="tipo" className={classeInput}>
                    {(Object.keys(TIPO_VINCULO_LABEL) as TipoVinculo[]).filter((t) => t !== "turno" || policiais.length > 0).map((t) => <option key={t} value={t}>{TIPO_VINCULO_LABEL[t]}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Cliente (contínuo ou temporário)">
                  <select name="pessoa_id" className={classeInput}>
                    {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </Campo>
                <input type="hidden" name="pessoa_tipo" value="cliente" />
                <Campo rotulo="Nome no vínculo"><input name="pessoa_nome" className={classeInput} placeholder="Nome completo" /></Campo>
                <div className="flex items-end"><Botao variante="secundario" className="w-full">Criar vínculo</Botao></div>
              </form>
            )}
            {gestao && policiais.length > 0 && (
              <form action={criarVinculoAction} className="mt-2 grid gap-2 sm:grid-cols-4">
                <input type="hidden" name="veiculo_id" value={v.id} />
                <input type="hidden" name="tipo" value="turno" />
                <input type="hidden" name="pessoa_tipo" value="policial" />
                <Campo rotulo="Policial (turno)">
                  <select name="pessoa_id" className={classeInput}>{policiais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
                </Campo>
                <Campo rotulo="Nome"><input name="pessoa_nome" className={classeInput} /></Campo>
                <div className="flex items-end"><Botao variante="secundario" className="w-full">Vínculo por turno</Botao></div>
              </form>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Vistorias: retirada e devolução lado a lado</Subtitulo>
            <ParVistoriasFrota retirada={par.retirada} devolucao={par.devolucao} contestacoes={contest} />
            {par.devolucao && contest.some((c) => c.status === "aberta") && gestao && (
              <div className="mt-3 space-y-2">
                {contest.filter((c) => c.status === "aberta").map((c) => (
                  <form key={c.id} action={decidirContestacaoAction} className="flex flex-wrap items-end gap-2 rounded-lg border border-borda p-2">
                    <input type="hidden" name="contestacao_id" value={c.id} />
                    <input type="hidden" name="voltar" value={`/frota/veiculos/${v.id}`} />
                    <div className="min-w-48 flex-1"><Campo rotulo={`Decidir: ${c.ponto}`}><input name="decisao" required className={classeInput} /></Campo></div>
                    <Botao name="resultado" value="aceita" variante="sucesso">Aceitar</Botao>
                    <Botao name="resultado" value="recusada" variante="secundario">Recusar</Botao>
                  </form>
                ))}
              </div>
            )}
            {(gestao || ctx.perm.oficina) && (par.retirada || par.devolucao) && (
              <div className="mt-3 grid gap-3 border-t border-borda pt-3 md:grid-cols-2">
                {[par.retirada, par.devolucao].filter(Boolean).map((x) => (
                  <form key={x!.id} action={posicaoUsuarioVistoria} className="space-y-1 rounded-lg border border-borda p-2 text-xs">
                    <input type="hidden" name="veiculo_id" value={v.id} />
                    <input type="hidden" name="vistoria_id" value={x!.id} />
                    <div className="font-semibold">Posição do usuário: {TIPO_VISTORIA_FROTA_LABEL[x!.tipo]}</div>
                    <input name="ponto" className={classeInput} placeholder="Ponto contestado (se for contestar)" />
                    <input name="justificativa" className={classeInput} placeholder="Justificativa" />
                    <label className="flex items-center gap-1"><input type="checkbox" name="foto" className="h-3 w-3" /> com foto</label>
                    <div className="flex gap-2">
                      <Botao name="posicao" value="concordar" variante="sucesso">Usuário concorda</Botao>
                      <Botao name="posicao" value="contestar" variante="secundario">Usuário contesta</Botao>
                    </div>
                  </form>
                ))}
              </div>
            )}
            {(gestao || ctx.perm.oficina) && (
              <form action={registrarVistoriaVinculo} className="mt-4 space-y-2 border-t border-borda pt-3">
                <input type="hidden" name="veiculo_id" value={v.id} />
                <input type="hidden" name="vinculo_id" value={vin?.id ?? vinculos[0]?.id ?? ""} />
                <div className="text-sm font-semibold">Registrar vistoria</div>
                <Campo rotulo="Tipo">
                  <select name="tipo" className={classeInput}><option value="retirada">Retirada</option><option value="devolucao">Devolução</option></select>
                </Campo>
                <ChecklistFrota kmPadrao={v.km_atual} comVideo />
                <Botao variante="secundario">Registrar vistoria</Botao>
              </form>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Prontuário: manutenções concluídas</Subtitulo>
            {prontuario.length === 0 ? <Vazio>Nenhuma manutenção concluída.</Vazio> : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Data</th><th className="py-1">Km</th><th className="py-1">Serviço</th><th className="py-1">Peças</th><th className="py-1 text-right">Dias parado</th>{ctx.perm.financeiro && <th className="py-1 text-right">Custo</th>}</tr></thead>
                <tbody className="divide-y divide-borda">
                  {prontuario.map((l) => (
                    <tr key={l.tarefa.id}>
                      <td className="py-2">{dataBr(l.tarefa.concluido_em ?? "")}</td>
                      <td className="py-2">{l.tarefa.km_conclusao ? l.tarefa.km_conclusao.toLocaleString("pt-BR") : "-"}</td>
                      <td className="py-2">{l.tarefa.titulo} <span className="text-xs text-texto-suave">({TIPO_TAREFA_LABEL[l.tarefa.tipo]}{l.tarefa.parceiro ? `, ${l.tarefa.parceiro.nome}` : ", oficina própria"})</span></td>
                      <td className="py-2 text-xs">{l.tarefa.pecas.map((p) => p.descricao).join("; ") || "-"}</td>
                      <td className="py-2 text-right">{l.diasParado}</td>
                      {ctx.perm.financeiro && <td className="py-2 text-right">{moeda(l.custo)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Cartao>
        </div>

        <div className="space-y-6">
          {ctx.perm.financeiro && (
            <Cartao className="border-primaria/40">
              <Subtitulo>Custo total do veículo</Subtitulo>
              <div className="text-3xl font-bold text-primaria">{moeda(custo)}</div>
              <p className="text-xs text-texto-suave">Soma das manutenções concluídas. O app sinaliza quando o veículo gasta demais em relação à frota.</p>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Status e histórico</Subtitulo>
            {gestao && (
              <form action={alterarStatusVeiculo} className="mb-3 space-y-2">
                <input type="hidden" name="veiculo_id" value={v.id} />
                <Campo rotulo="Mudar para">
                  <select name="status" className={classeInput} defaultValue="disponivel">
                    <option value="disponivel">Disponível (desbloquear / liberar)</option>
                    <option value="bloqueado">Bloqueado (com motivo)</option>
                    {ctx.modulos.includes("turno") && <option value="aguardando_liberacao">Aguardando liberação</option>}
                  </select>
                </Campo>
                <Campo rotulo="Motivo"><input name="motivo" className={classeInput} /></Campo>
                <Botao variante="secundario" className="w-full">Aplicar</Botao>
                <p className="text-xs text-texto-suave">Em manutenção, em lavação e com usuário mudam sozinhos pelas ações da fila e dos vínculos.</p>
              </form>
            )}
            <ul className="space-y-1 text-xs">
              {eventos.map((e) => (
                <li key={e.id} className="rounded bg-superficie-2 p-1.5">
                  {e.de ? `${STATUS_VEICULO_LABEL[e.de as keyof typeof STATUS_VEICULO_LABEL] ?? e.de} → ` : ""}<span className="font-medium">{STATUS_VEICULO_LABEL[e.para as keyof typeof STATUS_VEICULO_LABEL] ?? e.para}</span>
                  <div className="text-texto-suave">{dataHoraBr(e.data)} · {e.responsavel}{e.motivo ? ` · ${e.motivo}` : ""}</div>
                </li>
              ))}
            </ul>
          </Cartao>

          <Cartao>
            <Subtitulo>Km e previsão</Subtitulo>
            <form action={registrarKmFrotaAction} className="mb-3 flex items-end gap-2">
              <input type="hidden" name="veiculo_id" value={v.id} />
              <div className="flex-1"><Campo rotulo="Km atual"><input name="km" type="number" min={v.km_atual} defaultValue={v.km_atual} className={classeInput} /></Campo></div>
              <label className="mb-2 flex items-center gap-1 text-xs"><input type="checkbox" name="foto" defaultChecked className="h-3 w-3" /> foto</label>
              <Botao variante="secundario">Salvar</Botao>
            </form>
            <ul className="mb-2 space-y-0.5 text-xs text-texto-suave">{kms.map((k) => <li key={k.id} className="flex justify-between"><span>{k.km.toLocaleString("pt-BR")} km</span><span>{k.origem} · {dataBr(k.data)}</span></li>)}</ul>
            {previsoes.length > 0 && (
              <ul className="space-y-1 border-t border-borda pt-2 text-xs">
                {previsoes.map((p) => (
                  <li key={p.item} className="flex justify-between"><span>{p.item} aos {p.alvoKm.toLocaleString("pt-BR")} km</span><span className={p.situacao === "pedir_agora" ? "text-red-400" : p.situacao === "em_breve" ? "text-amber-400" : "text-texto-suave"}>{p.dataPrevista ? dataBr(p.dataPrevista) : "-"}</span></li>
                ))}
              </ul>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Documentos</Subtitulo>
            <ul className="space-y-1 text-xs">{docs.map((d) => <li key={d.id}>📄 {d.tipo} · {d.nome_arquivo}</li>)}</ul>
            <p className="mt-2 text-xs text-texto-suave">Documentos do veículo ficam no prontuário; o motorista e o contrato aparecem na <Link href={`/frota/busca?placa=${v.placa}`} className="text-primaria underline">busca por placa e hora</Link>.</p>
          </Cartao>
          <Cartao>
            <Subtitulo>Vistorias registradas</Subtitulo>
            <ul className="space-y-1 text-xs">{vistorias.slice(0, 6).map((x) => <li key={x.id} className="flex justify-between"><span>{TIPO_VISTORIA_FROTA_LABEL[x.tipo]} · {x.autor}</span><span className="text-texto-suave">{dataBr(x.data)}</span></li>)}</ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
