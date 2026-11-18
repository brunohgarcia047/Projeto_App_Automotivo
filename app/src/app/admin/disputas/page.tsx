import Link from "next/link";
import { resolverDisputaAction } from "@/actions/admin";
import { listarDisputas } from "@/lib/repo";
import { TIPO_DISPUTA_LABEL, contextoDisputa, resumoDisputas } from "@/lib/admin-analise";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Estatistica, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const dias = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

export default async function DisputasPage(props: PageProps<"/admin/disputas">) {
  const sp = await props.searchParams;
  const disputas = listarDisputas();
  const r = resumoDisputas();
  const maxTipo = Math.max(1, ...r.porTipo.map((t) => t.n));
  return (
    <>
      <Titulo>Disputas</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Estatistica rotulo="Em andamento" valor={r.abertas} destaque />
        <Estatistica rotulo="Taxa de disputa" valor={pct(r.taxa)} />
        <Estatistica rotulo="Tempo médio em aberto" valor={r.abertas ? `${r.idadeMediaAbertasDias.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} dias` : "-"} />
        <Estatistica rotulo="Resolvidas" valor={r.resolvidas} />
      </div>

      {r.total > 0 && (
        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          <Cartao>
            <Subtitulo>Por tipo</Subtitulo>
            <div className="space-y-2">
              {r.porTipo.map((t) => (
                <div key={t.tipo}>
                  <div className="flex justify-between text-sm"><span>{TIPO_DISPUTA_LABEL[t.tipo as keyof typeof TIPO_DISPUTA_LABEL] ?? t.tipo}</span><span className="font-semibold">{t.n}</span></div>
                  <div className="mt-1 h-2 rounded bg-superficie-2"><div className="h-2 rounded bg-texto" style={{ width: `${(t.n / maxTipo) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </Cartao>
          <Cartao>
            <Subtitulo>Por prestador</Subtitulo>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Prestador</th><th className="py-1 text-right">Disputas</th><th className="py-1 text-right">Taxa</th></tr></thead>
              <tbody className="divide-y divide-borda">
                {r.porPrestador.slice(0, 5).map((p) => (
                  <tr key={p.id}><td className="py-1.5">{p.nome}</td><td className="py-1.5 text-right">{p.n} de {p.os}</td><td className={`py-1.5 text-right font-semibold ${p.taxa > 0.05 ? "text-red-600" : ""}`}>{pct(p.taxa)}</td></tr>
                ))}
              </tbody>
            </table>
          </Cartao>
          <Cartao>
            <Subtitulo>Como terminam</Subtitulo>
            {r.resolvidas === 0 ? <p className="text-sm text-texto-suave">Nenhuma resolvida ainda</p> : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span>Liberado ao prestador</span><span className="font-semibold">{r.desfecho.liberado}</span></div>
                <div className="flex justify-between"><span>Estornado ao cliente</span><span className="font-semibold">{r.desfecho.estornado}</span></div>
                <div className="flex justify-between"><span>Sem efeito no pagamento</span><span className="font-semibold">{r.desfecho.outro}</span></div>
              </div>
            )}
          </Cartao>
        </div>
      )}

      {disputas.length === 0 ? (
        <Vazio>Nenhuma disputa</Vazio>
      ) : (
        <div className="space-y-4">
          {disputas.map((d) => {
            const aberta = d.status === "aberta";
            const ctx = aberta ? contextoDisputa(d) : null;
            return (
              <Cartao key={d.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{TIPO_DISPUTA_LABEL[d.tipo] ?? d.tipo} · <Link href={`/admin/os/${d.os_id}`} className="text-primaria hover:underline">OS #{d.os_id}</Link></div>
                    <div className="text-xs text-texto-suave">
                      aberta por {d.aberta_por} · {dataHoraBr(d.criado_em)}{aberta ? ` · há ${dias(d.criado_em)} dia(s)` : ""} · {d.os.cliente.nome} × {d.os.prestador.nome} · pagamento: {d.os.pagamento}
                    </div>
                    <p className="mt-1 text-sm text-texto">{d.descricao}</p>
                    <div className="mt-1 text-xs text-texto-suave">
                      Provas: {d.os.vistorias.length} vistoria(s) ({d.os.vistorias.map((v) => v.tipo).join(", ") || "nenhuma"}), {d.os.itens.length} item(ns), {d.os.avaliacao ? "avaliação registrada" : "sem avaliação"}.
                    </div>
                    {d.decisao && <div className="mt-1 rounded bg-superficie-2 p-2 text-sm">Decisão: {d.decisao}</div>}
                  </div>
                  <Etiqueta cor={aberta ? "red" : "green"}>{d.status}</Etiqueta>
                </div>

                {ctx && (
                  <div className="mt-3 grid gap-2 rounded-xl bg-superficie-2 p-3 text-sm sm:grid-cols-3">
                    <div><div className="text-xs text-texto-suave">Valor da OS</div><div className="font-semibold">{moeda(ctx.total)}</div></div>
                    <div><div className="text-xs text-texto-suave">Disputas deste prestador</div><div className="font-semibold">{ctx.doPrestador.n} de {ctx.doPrestador.os} OS ({pct(ctx.doPrestador.taxa)}) <span className="font-normal text-texto-suave">· geral {pct(ctx.mediaPlataforma)}</span></div></div>
                    <div><div className="text-xs text-texto-suave">Casos parecidos resolvidos</div><div className="font-semibold">{ctx.parecidas === 0 ? "nenhum" : `${ctx.parecidas}: ${ctx.liberadas} liberado(s), ${ctx.estornadas} estornado(s)`}</div></div>
                  </div>
                )}

                {aberta && (
                  <form action={resolverDisputaAction} className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="disputa_id" value={d.id} />
                    <div className="min-w-64 flex-1"><Campo rotulo="Decisão (texto para as partes)"><input name="decisao" required className={classeInput} /></Campo></div>
                    <Campo rotulo="Efeito no pagamento">
                      <select name="efeito" className={classeInput}>
                        <option value="nenhum">Nenhum</option>
                        <option value="liberar">Liberar ao prestador</option>
                        <option value="estornar">Estornar ao cliente</option>
                      </select>
                    </Campo>
                    <Botao>Resolver</Botao>
                  </form>
                )}
              </Cartao>
            );
          })}
        </div>
      )}
    </>
  );
}
