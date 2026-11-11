import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { conferirDocumentoVeiculo, registrarKmVeiculo, registrarVistoriaInicial } from "@/actions/cliente";
import { alertasDoVeiculo, listarKm, listarOSDoVeiculo, listarVistorias, obterVeiculo } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { ORIGEM_KM_LABEL, PORTES, TIPO_VISTORIA_LABEL } from "@/lib/tipos";
import { ChecklistVistoria } from "@/components/Vistorias";
import { Aviso, Botao, Campo, Cartao, EtiquetaStatus, Semaforo, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function VeiculoPage(props: PageProps<"/cliente/veiculos/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const { novo } = await props.searchParams;
  const veiculo = obterVeiculo(Number(id));
  if (!veiculo) notFound();
  if (veiculo.cliente_id !== s.id) redirect("/cliente");

  const kms = listarKm(veiculo.id);
  const vistorias = listarVistorias(veiculo.id);
  const ordens = listarOSDoVeiculo(veiculo.id);
  const alertas = alertasDoVeiculo(veiculo);
  const temVistoriaInicial = vistorias.some((v) => v.tipo === "inicial");

  return (
    <>
      <Titulo sub={`${veiculo.placa} · ${veiculo.ano} · ${PORTES[veiculo.porte]} · ${veiculo.km_atual.toLocaleString("pt-BR")} km`}>
        {veiculo.marca} {veiculo.modelo}
      </Titulo>
      {novo && <Aviso tipo="sucesso">Veículo cadastrado! Faça a vistoria inicial para começar o prontuário.</Aviso>}
      {!veiculo.documento_conferido && (
        <Aviso tipo="info">
          Ano e versão ainda não foram conferidos com o documento. Isso evita peça incompatível e retificação na oficina.
          <form action={conferirDocumentoVeiculo} className="mt-2">
            <input type="hidden" name="veiculo_id" value={veiculo.id} />
            <Botao variante="secundario">Conferi com o documento / chassi</Botao>
          </form>
        </Aviso>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Alertas de manutenção</Subtitulo>
            {alertas.length === 0 ? (
              <p className="text-sm text-zinc-500">Nenhum alerta no momento. Continue registrando o km.</p>
            ) : (
              <ul className="space-y-2">
                {alertas.map((a) => (
                  <li key={a.servico.id} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-sm">
                    <span className="flex items-center gap-2">
                      <Semaforo cor={a.semaforo} />
                      <span className="font-medium">{a.servico.nome}</span>
                      <span className="text-xs text-zinc-500">{a.motivo}</span>
                    </span>
                    <Link
                      href={`/cliente/prestadores?categoria=${a.servico.categoria}&servico=${a.servico.id}&veiculo=${veiculo.id}`}
                      className="text-blue-700 hover:underline"
                    >
                      Comparar oficinas
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-zinc-400">
              O semáforo é referência do manual do fabricante. A decisão técnica é da oficina.
            </p>
          </Cartao>

          <Cartao>
            <Subtitulo>Histórico de serviços</Subtitulo>
            {ordens.length === 0 ? (
              <Vazio>Nenhum serviço registrado para este veículo.</Vazio>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {ordens.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/cliente/os/${o.id}`} className="text-blue-700 hover:underline">
                      OS #{o.id} · {o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}
                    </Link>
                    <span className="flex items-center gap-2 text-xs text-zinc-500">
                      {dataBr(o.data_agendada)} <EtiquetaStatus status={o.status} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {ordens.some((o) => o.itens.some((i) => i.garantia_meses > 0 && !i.retificacao)) && (
              <div className="mt-3 text-xs text-zinc-600">
                <span className="font-medium">Garantias registradas:</span>{" "}
                {ordens
                  .filter((o) => o.status === "concluida")
                  .flatMap((o) => o.itens.filter((i) => i.garantia_meses > 0).map((i) => `${i.descricao} (${i.garantia_meses} meses)`))
                  .join("; ") || "nenhuma concluída ainda"}
              </div>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Vistorias</Subtitulo>
            {vistorias.length === 0 ? (
              <p className="text-sm text-zinc-500">Nenhuma vistoria ainda.</p>
            ) : (
              <ul className="divide-y divide-zinc-100 text-sm">
                {vistorias.map((v) => {
                  const check = JSON.parse(v.checklist) as Record<string, boolean>;
                  const ok = Object.values(check).filter(Boolean).length;
                  const total = Object.keys(check).length;
                  return (
                    <li key={v.id} className="py-2">
                      <div className="flex justify-between">
                        <span className="font-medium">
                          {TIPO_VISTORIA_LABEL[v.tipo]}
                          {v.os_id ? ` (OS #${v.os_id})` : ""}
                        </span>
                        <span className="text-xs text-zinc-500">{dataBr(v.data)}</span>
                      </div>
                      <div className="text-xs text-zinc-600">
                        {ok}/{total} itens OK{v.observacoes ? ` · ${v.observacoes}` : ""}
                      </div>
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
            <p className="mb-3 text-xs text-zinc-500">
              Sem rastreador, o app pede uma foto do painel por semana. Nesta versão, digite o km.
            </p>
            <form action={registrarKmVeiculo} className="space-y-3">
              <input type="hidden" name="veiculo_id" value={veiculo.id} />
              <Campo rotulo="Km atual">
                <input name="km" type="number" min={veiculo.km_atual} defaultValue={veiculo.km_atual} className={classeInput} />
              </Campo>
              <Botao className="w-full" variante="secundario">Salvar km</Botao>
            </form>
            <ul className="mt-4 space-y-1 text-xs text-zinc-600">
              {kms.slice(0, 5).map((k) => (
                <li key={k.id} className="flex justify-between">
                  <span>{k.km.toLocaleString("pt-BR")} km</span>
                  <span>{ORIGEM_KM_LABEL[k.origem]} · {dataBr(k.data)}</span>
                </li>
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
        </div>
      </div>
    </>
  );
}
