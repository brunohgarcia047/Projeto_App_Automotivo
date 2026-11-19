import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { conferirDocumentoVeiculo, escolherMotorAction, pedirLaudo, registrarKmVeiculo, registrarVistoriaInicial } from "@/actions/cliente";
import {
  alertasDoVeiculo,
  estimativaKmSemanal,
  garantiasVigentes,
  listarKm,
  listarLaudosDoVeiculo,
  listarOSDoVeiculo,
  listarPrestadores,
  listarVistorias,
  obterVeiculo,
} from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { defeitoResolvidoEmOS, defeitosDoModelo, encontrarModelos, vincularVeiculo } from "@/lib/referencia";
import { FichaReferencia, PadroesGerais, PontosAtencao } from "@/components/FichaReferencia";
import { dataBr } from "@/lib/orcamento";
import { ORIGEM_KM_LABEL, PORTES, TIPO_LAUDO_LABEL, TIPO_VISTORIA_LABEL } from "@/lib/tipos";
import { ChecklistVistoria } from "@/components/Vistoria";
import { Aviso, Botao, Campo, Cartao, Etiqueta, EtiquetaStatus, Semaforo, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function VeiculoPage(props: PageProps<"/cliente/veiculos/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const veiculo = obterVeiculo(Number(id));
  if (!veiculo) notFound();
  if (veiculo.cliente_id !== s.id) redirect("/cliente");

  const kms = listarKm(veiculo.id);
  const vistorias = listarVistorias(veiculo.id);
  const ordens = listarOSDoVeiculo(veiculo.id);
  const ref = vincularVeiculo(veiculo); // liga sozinho quando só há um motor possível
  const opcoesMotor = ref ? [] : encontrarModelos(veiculo.marca, veiculo.modelo, veiculo.ano);
  const defeitos = defeitosDoModelo(veiculo.marca, veiculo.modelo);
  const resolvidos = Object.fromEntries(defeitos.map((d) => [d.id, defeitoResolvidoEmOS(veiculo.id, d)]).filter(([, r]) => r));
  const alertas = alertasDoVeiculo({ ...veiculo, ref_modelo_id: ref?.id ?? veiculo.ref_modelo_id });
  const laudos = listarLaudosDoVeiculo(veiculo.id);
  const garantias = garantiasVigentes(s.id).filter((g) => g.os.veiculo_id === veiculo.id);
  const temVistoriaInicial = vistorias.some((v) => v.tipo === "inicial");
  const mediaSemanal = estimativaKmSemanal(veiculo.id);
  const empresasVistoria = listarPrestadores(["vistoria"]);
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`${veiculo.placa} · ${veiculo.ano} · ${PORTES[veiculo.porte]} · ${veiculo.km_atual.toLocaleString("pt-BR")} km`}>
        <span className="flex items-center gap-3">
          {veiculo.marca} {veiculo.modelo}
          {veiculo.certificado === 1 && <Etiqueta cor="green">Certificado (cautelar aprovada)</Etiqueta>}
        </span>
      </Titulo>
      {sp.novo && <Aviso tipo="sucesso">Veículo cadastrado</Aviso>}
      {sp.laudo && <Aviso tipo="sucesso">Vistoria solicitada</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {!veiculo.documento_conferido && (
        <Aviso tipo="info">
          Ano e versão não conferidos
          <form action={conferirDocumentoVeiculo} className="mt-2">
            <input type="hidden" name="veiculo_id" value={veiculo.id} />
            <Botao variante="secundario">Conferi com o documento</Botao>
          </form>
        </Aviso>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Alertas de manutenção</Subtitulo>
            {alertas.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum alerta</p>
            ) : (
              <ul className="space-y-2">
                {alertas.map((a) => (
                  <li key={a.servico.id} className="flex items-center justify-between rounded-lg bg-superficie-2 px-3 py-2 text-sm">
                    <span className="flex items-center gap-2">
                      <Semaforo cor={a.semaforo} />
                      <span className="font-medium">{a.servico.nome}</span>
                      <span className="text-xs text-texto-suave">{a.motivo}</span>
                    </span>
                    <Link href={`/cliente/buscar?servico=${a.servico.id}&veiculo=${veiculo.id}`} className="text-primaria hover:underline">Comparar</Link>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          {ref ? (
            <FichaReferencia modeloId={ref.id} perfil="cliente" />
          ) : opcoesMotor.length > 1 ? (
            <Cartao>
              <Subtitulo>Qual é o motor do seu carro?</Subtitulo>
              <form action={escolherMotorAction} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="veiculo_id" value={veiculo.id} />
                <select name="ref_modelo_id" className={classeInput}>
                  {opcoesMotor.map((m) => <option key={m.id} value={m.id}>{m.geracao} · motor {m.motor}</option>)}
                </select>
                <Botao variante="secundario">Confirmar motor</Botao>
              </form>
            </Cartao>
          ) : (
            <>
              <Aviso tipo="info">Modelo em análise: ainda não temos a ficha do seu carro.</Aviso>
              <PadroesGerais />
            </>
          )}
          {defeitos.length > 0 && <PontosAtencao defeitos={defeitos} resolvidos={resolvidos as Record<number, { osId: number; data: string }>} />}

          <Cartao>
            <Subtitulo>Histórico de serviços</Subtitulo>
            {ordens.length === 0 ? (
              <Vazio>Nenhum serviço registrado</Vazio>
            ) : (
              <ul className="divide-y divide-borda">
                {ordens.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/cliente/os/${o.id}`} className="text-primaria hover:underline">OS #{o.id} · {o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}</Link>
                    <span className="flex items-center gap-2 text-xs text-texto-suave">{dataBr(o.data_agendada)} <EtiquetaStatus status={o.status} /></span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          <div className="grid gap-6 md:grid-cols-2">
            <Cartao>
              <Subtitulo>Garantias vigentes</Subtitulo>
              {garantias.length === 0 ? (
                <p className="text-sm text-texto-suave">Nenhuma garantia ativa</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {garantias.map((g) => (
                    <li key={`${g.os.id}-${g.item.id}`} className="flex justify-between">
                      <span>{g.item.descricao}</span>
                      <Etiqueta cor={g.diasRestantes < 30 ? "amber" : "green"}>{g.diasRestantes} dias</Etiqueta>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>
            <Cartao>
              <Subtitulo>Laudos de vistoria</Subtitulo>
              {laudos.length === 0 ? (
                <p className="text-sm text-texto-suave">Nenhum laudo</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {laudos.map((l) => (
                    <li key={l.id} className="flex justify-between">
                      <span>{TIPO_LAUDO_LABEL[l.tipo]} · {l.prestador.nome}</span>
                      <Etiqueta cor={l.resultado === "aprovado" ? "green" : l.resultado === "reprovado" ? "red" : "amber"}>{l.resultado}</Etiqueta>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>
          </div>

          <Cartao>
            <Subtitulo>Vistorias</Subtitulo>
            {vistorias.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhuma vistoria</p>
            ) : (
              <ul className="divide-y divide-borda text-sm">
                {vistorias.map((v) => {
                  const check = JSON.parse(v.checklist) as Record<string, boolean>;
                  const ok = Object.values(check).filter(Boolean).length;
                  const total = Object.keys(check).length;
                  return (
                    <li key={v.id} className="py-2">
                      <div className="flex justify-between">
                        <span className="font-medium">{TIPO_VISTORIA_LABEL[v.tipo]}{v.os_id ? ` (OS #${v.os_id})` : ""}</span>
                        <span className="text-xs text-texto-suave">{dataBr(v.data)}</span>
                      </div>
                      <div className="text-xs text-texto-suave">{ok}/{total} itens OK{v.observacoes ? ` · ${v.observacoes}` : ""}</div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Registrar km</Subtitulo>
            <p className="mb-3 text-xs text-texto-suave">
              {mediaSemanal !== null ? `Média: ${mediaSemanal.toLocaleString("pt-BR")} km/semana` : ""}
            </p>
            <form action={registrarKmVeiculo} className="space-y-3">
              <input type="hidden" name="veiculo_id" value={veiculo.id} />
              <Campo rotulo="Km atual"><input name="km" type="number" min={veiculo.km_atual} defaultValue={veiculo.km_atual} className={classeInput} /></Campo>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="foto" defaultChecked className="h-4 w-4" /> Com foto do painel (simulado)</label>
              <Botao className="w-full" variante="secundario">Salvar km</Botao>
            </form>
            <ul className="mt-4 space-y-1 text-xs text-texto-suave">
              {kms.slice(0, 5).map((k) => (
                <li key={k.id} className="flex justify-between"><span>{k.km.toLocaleString("pt-BR")} km</span><span>{ORIGEM_KM_LABEL[k.origem]} · {dataBr(k.data)}</span></li>
              ))}
            </ul>
          </Cartao>

          {!temVistoriaInicial && (
            <Cartao>
              <Subtitulo>Vistoria inicial (grátis)</Subtitulo>
              <form action={registrarVistoriaInicial} className="space-y-3">
                <input type="hidden" name="veiculo_id" value={veiculo.id} />
                <ChecklistVistoria kmPadrao={veiculo.km_atual} />
                <Botao className="w-full">Concluir vistoria</Botao>
              </form>
            </Cartao>
          )}

          {empresasVistoria.length > 0 && (
            <Cartao>
              <Subtitulo>Pedir cautelar</Subtitulo>
              <form action={pedirLaudo} className="space-y-2">
                <input type="hidden" name="veiculo_id" value={veiculo.id} />
                <input type="hidden" name="tipo" value="cautelar" />
                <Campo rotulo="Empresa de vistoria">
                  <select name="prestador_id" className={classeInput}>
                    {empresasVistoria.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Data"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                <Botao variante="secundario" className="w-full">Agendar cautelar</Botao>
              </form>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Vender este carro</Subtitulo>
            <Link href="/cliente/vender" className="block rounded-lg bg-primaria px-4 py-2 text-center text-sm font-bold text-primaria-texto">Anunciar</Link>
          </Cartao>
        </div>
      </div>
    </>
  );
}
