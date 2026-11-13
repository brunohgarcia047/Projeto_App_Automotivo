import Link from "next/link";
import { criarTarefaAction } from "@/actions/frota";
import { gerarTarefasPreventivas, listarFila, listarVeiculosFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, formatarHoras, horasEntre } from "@/lib/orcamento";
import { STATUS_TAREFA_LABEL, TIPO_TAREFA_LABEL, type TipoTarefa } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

// Fila única do mecânico: placa, modelo, serviço e prazo. Quem está esperando e PANE ficam no topo.
export default async function FilaPage(props: PageProps<"/frota/fila">) {
  const ctx = await exigirFrota({ modulo: "fila_mecanico", permissao: "oficina" });
  const sp = await props.searchParams;
  gerarTarefasPreventivas(ctx.frota);
  const fila = listarFila(ctx.frota.id);
  const veiculos = listarVeiculosFrota(ctx.frota.id);
  const tiposManuais: TipoTarefa[] = ["agendamento", "relato", "corretiva", "lavacao", "preventiva"];

  return (
    <>
      <Titulo sub="Tarefas vêm das lavações pedidas na devolução, das preventivas pelo km e dos agendamentos ou relatos dos usuários. O cartão abre o histórico do carro e o problema relatado.">
        Fila de trabalho
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {fila.length === 0 ? <Vazio>Fila vazia. Bom trabalho!</Vazio> : fila.map((t) => {
            const atrasada = t.prazo && t.prazo < new Date().toISOString().slice(0, 10) && t.status !== "encaminhada";
            return (
              <Link
                key={t.id}
                href={`/frota/fila/${t.id}`}
                className={`block rounded-xl border-2 p-4 hover:border-primaria ${t.tipo === "pane" ? "border-red-500 bg-red-500/10" : t.espera ? "border-amber-400 bg-amber-400/10" : "border-borda bg-superficie"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-lg font-bold">{t.veiculo.placa}</span> <span className="text-texto-suave">{t.veiculo.marca} {t.veiculo.modelo}</span>
                    <div className="font-medium">{t.titulo}</div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {t.tipo === "pane" && <Etiqueta cor="red">PANE</Etiqueta>}
                    {t.espera === 1 && <Etiqueta cor="amber">alguém esperando</Etiqueta>}
                    <Etiqueta>{TIPO_TAREFA_LABEL[t.tipo]}</Etiqueta>
                    <Etiqueta cor={t.status === "iniciada" ? "blue" : t.status === "encaminhada" ? "purple" : "zinc"}>{STATUS_TAREFA_LABEL[t.status]}</Etiqueta>
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-texto-suave">
                  <span>Prazo: {t.prazo ? dataBr(t.prazo) : "sem prazo"}{atrasada ? " (atrasada)" : ""}</span>
                  {t.motorista && <span>Com: {t.motorista}</span>}
                  {t.iniciado_em && <span>Em execução há {formatarHoras(horasEntre(t.iniciado_em, null))}</span>}
                  <span>Origem: {t.origem || "-"}{t.solicitante ? ` · ${t.solicitante}` : ""}</span>
                </div>
              </Link>
            );
          })}
        </div>
        <Cartao>
          <Subtitulo>Nova tarefa</Subtitulo>
          <form action={criarTarefaAction} className="space-y-2">
            <Campo rotulo="Veículo">
              <select name="veiculo_id" className={classeInput}>{veiculos.map((v) => <option key={v.id} value={v.id}>{v.placa} · {v.modelo}</option>)}</select>
            </Campo>
            <Campo rotulo="Tipo">
              <select name="tipo" className={classeInput}>{tiposManuais.map((t) => <option key={t} value={t}>{TIPO_TAREFA_LABEL[t]}</option>)}</select>
            </Campo>
            <Campo rotulo="Serviço"><input name="titulo" required className={classeInput} /></Campo>
            <Campo rotulo="Descrição / problema relatado"><textarea name="descricao" rows={2} className={classeInput} /></Campo>
            <Campo rotulo="Prazo"><input name="prazo" type="date" className={classeInput} /></Campo>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="espera" className="h-4 w-4" /> Tem alguém esperando</label>
            <Botao className="w-full">Criar tarefa</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
