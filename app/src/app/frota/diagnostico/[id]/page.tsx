import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { obterTarefa, prontuarioVeiculo, vinculoAtual } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, dataHoraBr } from "@/lib/orcamento";
import { Cartao, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

// Diagnóstico completo (fotos, vídeo e lista de peças) para lançar no sistema de licitação.
// O app NÃO substitui a licitação: apenas organiza os dados.
export default async function DiagnosticoPage(props: PageProps<"/frota/diagnostico/[id]">) {
  const ctx = await exigirFrota({ modulo: "turno" });
  const { id } = await props.params;
  const t = obterTarefa(Number(id));
  if (!t) notFound();
  if (t.frotista_id !== ctx.frota.id) redirect("/frota");
  const hist = prontuarioVeiculo(t.veiculo_id).slice(0, 5);
  const vin = vinculoAtual(t.veiculo_id);
  const pecas = t.pecas.filter((p) => p.descricao.startsWith("Licitação:"));
  return (
    <>
      <Titulo sub="Pronto para copiar para o sistema de licitação. O app não substitui a licitação.">Diagnóstico para licitação</Titulo>
      <Cartao className="mb-4">
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <div><span className="text-texto-suave">Viatura:</span> <Link href={`/frota/veiculos/${t.veiculo_id}`} className="font-bold text-primaria hover:underline">{t.veiculo.placa}</Link> · {t.veiculo.marca} {t.veiculo.modelo} {t.veiculo.ano}</div>
          <div><span className="text-texto-suave">RENAVAM:</span> {t.veiculo.renavam} · <span className="text-texto-suave">Km:</span> {t.veiculo.km_atual.toLocaleString("pt-BR")}</div>
          <div><span className="text-texto-suave">Serviço:</span> {t.titulo}</div>
          <div><span className="text-texto-suave">Aberto em:</span> {dataHoraBr(t.criado_em)} · <span className="text-texto-suave">por</span> {t.solicitante}</div>
        </div>
        <div className="mt-2 flex gap-1"><Etiqueta cor="purple">{t.status === "encaminhada" ? "encaminhado para a licitação" : t.status}</Etiqueta>{vin && <Etiqueta>com {vin.pessoa_nome}</Etiqueta>}</div>
      </Cartao>
      <Cartao className="mb-4"><Subtitulo>Diagnóstico do mecânico</Subtitulo><p className="text-sm">{t.diagnostico || "Sem diagnóstico registrado."}</p><p className="mt-2 text-xs text-texto-suave">Problema relatado: {t.descricao}</p></Cartao>
      <Cartao className="mb-4">
        <Subtitulo>Lista de peças e serviços</Subtitulo>
        {pecas.length === 0 ? <p className="text-sm text-texto-suave">Nenhuma peça listada.</p> : <ol className="list-decimal space-y-1 pl-5 text-sm">{pecas.map((p) => <li key={p.id}>{p.descricao.replace("Licitação: ", "")}</li>)}</ol>}
      </Cartao>
      <Cartao>
        <Subtitulo>Histórico do veículo</Subtitulo>
        {hist.length === 0 ? <p className="text-sm text-texto-suave">Sem manutenções concluídas.</p> : <ul className="text-sm">{hist.map((h) => <li key={h.tarefa.id}>{dataBr(h.tarefa.concluido_em ?? "")} · {h.tarefa.titulo} · {h.tarefa.km_conclusao ? `${h.tarefa.km_conclusao.toLocaleString("pt-BR")} km` : ""}</li>)}</ul>}
        <p className="mt-2 text-xs text-texto-suave">Fotos e vídeo do diagnóstico ficam anexados à tarefa (simulado nesta versão).</p>
      </Cartao>
    </>
  );
}
