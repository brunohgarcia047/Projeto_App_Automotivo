import Link from "next/link";
import { redirect } from "next/navigation";
import { decidirContestacaoAction } from "@/actions/frota";
import { gerarTarefasPreventivas, listarContestacoesAbertas, listarFila, listarVeiculosFrota, previsoesVeiculo, resumoFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { moeda } from "@/lib/orcamento";
import { STATUS_VEICULO_LABEL, TIPO_TAREFA_LABEL, type StatusVeiculoFrota } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Estatistica, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function FrotaHome(props: PageProps<"/frota">) {
  const ctx = await exigirFrota();
  const sp = await props.searchParams;
  if (ctx.perm.oficina && !ctx.perm.gestao) redirect(ctx.modulos.includes("turno") ? "/frota/painel" : "/frota/fila");
  if (ctx.perm.somenteConsulta && ctx.modulos.includes("turno")) redirect("/frota/painel");
  if (ctx.perm.somenteConsulta) redirect("/frota/veiculos");
  gerarTarefasPreventivas(ctx.frota);
  const r = resumoFrota(ctx.frota);
  const fila = listarFila(ctx.frota.id).slice(0, 5);
  const contestacoes = listarContestacoesAbertas(ctx.frota.id);
  const alertasPrev = listarVeiculosFrota(ctx.frota.id)
    .flatMap((v) => previsoesVeiculo(v, ctx.frota).filter((p) => p.situacao !== "ok").map((p) => ({ v, p })))
    .slice(0, 6);

  return (
    <>
      <Titulo sub={`${ctx.frota.nome} · plano: ${ctx.frota.plano}${ctx.frota.condicao ? ` · ${ctx.frota.condicao}` : ""}`}>Painel da frota</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
        <Estatistica rotulo="Veículos" valor={r.total} destaque />
        {(Object.keys(STATUS_VEICULO_LABEL) as StatusVeiculoFrota[]).map((s) => (
          <Cartao key={s} className="py-4">
            <div className="text-xs text-texto-suave">{STATUS_VEICULO_LABEL[s]}</div>
            <div className="text-2xl font-bold">{r.porStatus[s] ?? 0}</div>
          </Cartao>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Etiqueta cor="amber">Fila da oficina: {r.filaAberta}</Etiqueta>
        {r.espera > 0 && <Etiqueta cor="red">Com alguém esperando / PANE: {r.espera}</Etiqueta>}
        {ctx.perm.financeiro && <Etiqueta>Custo total de manutenção: {moeda(r.custoTotal)}</Etiqueta>}
        {r.gastandoDemais.length > 0 && <Etiqueta cor="red">Gastando demais: {r.gastandoDemais.map((g) => g.veiculo.placa).join(", ")}</Etiqueta>}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <div className="mb-2 flex items-center justify-between">
            <Subtitulo>Fila de trabalho</Subtitulo>
            <Link href="/frota/fila" className="text-xs text-primaria hover:underline">abrir fila</Link>
          </div>
          {fila.length === 0 ? (
            <p className="text-sm text-texto-suave">Fila vazia.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {fila.map((t) => (
                <li key={t.id}>
                  <Link href={`/frota/fila/${t.id}`} className="flex items-center justify-between rounded-lg bg-superficie-2 px-3 py-2 hover:bg-borda">
                    <span><span className="font-semibold">{t.veiculo.placa}</span> {t.titulo}</span>
                    <span className="flex gap-1">
                      {t.espera === 1 && <Etiqueta cor="red">esperando</Etiqueta>}
                      <Etiqueta>{TIPO_TAREFA_LABEL[t.tipo]}</Etiqueta>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
        <Cartao>
          <Subtitulo>Avisos de manutenção preventiva (pela média de km por dia)</Subtitulo>
          {alertasPrev.length === 0 ? (
            <p className="text-sm text-texto-suave">Nenhum aviso.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {alertasPrev.map(({ v, p }) => (
                <li key={`${v.id}-${p.item}`} className="flex justify-between">
                  <Link href={`/frota/veiculos/${v.id}`} className="text-primaria hover:underline">{v.placa} {v.modelo}</Link>
                  <span>
                    {p.item}{" "}
                    <Etiqueta cor={p.situacao === "pedir_agora" ? "red" : "amber"}>{p.situacao === "pedir_agora" ? "agora" : "em breve"}</Etiqueta>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>

      {contestacoes.length > 0 && (
        <div className="mt-6">
          <Subtitulo>Contestações de vistoria para decidir</Subtitulo>
          <div className="space-y-3">
            {contestacoes.map((c) => (
              <Cartao key={c.id}>
                <div className="text-sm">
                  <Link href={`/frota/veiculos/${c.veiculo.id}`} className="font-semibold text-primaria hover:underline">{c.veiculo.placa}</Link> · ponto:{" "}
                  <span className="font-medium">{c.ponto}</span> · {c.justificativa}
                </div>
                <form action={decidirContestacaoAction} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="contestacao_id" value={c.id} />
                  <input type="hidden" name="voltar" value="/frota" />
                  <div className="min-w-64 flex-1">
                    <Campo rotulo="Decisão"><input name="decisao" required className={classeInput} placeholder="Sem acordo, resolvem fora do app" /></Campo>
                  </div>
                  <Botao name="resultado" value="aceita" variante="sucesso">Aceitar contestação</Botao>
                  <Botao name="resultado" value="recusada" variante="secundario">Recusar</Botao>
                </form>
              </Cartao>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
