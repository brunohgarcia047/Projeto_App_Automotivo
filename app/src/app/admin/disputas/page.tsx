import Link from "next/link";
import { resolverDisputaAction } from "@/actions/admin";
import { listarDisputas } from "@/lib/repo";
import { dataHoraBr } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

const TIPO: Record<string, string> = { avaria_saida: "Avaria na saída", avaliacao: "Contestação de avaliação", atraso: "Atraso", estorno: "Estorno" };

export default async function DisputasPage(props: PageProps<"/admin/disputas">) {
  const sp = await props.searchParams;
  const disputas = listarDisputas();
  return (
    <>
      <Titulo sub="Contestações, avarias, atrasos, estornos e golpes. O app reúne as provas (vistorias lado a lado, fotos, notas); a decisão final é das partes ou da justiça. Punição exige revisão humana.">
        Disputas
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {disputas.length === 0 ? (
        <Vazio>Nenhuma disputa.</Vazio>
      ) : (
        <div className="space-y-4">
          {disputas.map((d) => (
            <Cartao key={d.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{TIPO[d.tipo] ?? d.tipo} · <Link href={`/cliente/os/${d.os_id}`} className="text-primaria hover:underline">OS #{d.os_id}</Link></div>
                  <div className="text-xs text-texto-suave">
                    aberta por {d.aberta_por} · {dataHoraBr(d.criado_em)} · {d.os.cliente.nome} × {d.os.prestador.nome} · pagamento: {d.os.pagamento}
                  </div>
                  <p className="mt-1 text-sm text-texto">{d.descricao}</p>
                  <div className="mt-1 text-xs text-texto-suave">
                    Provas: {d.os.vistorias.length} vistoria(s) ({d.os.vistorias.map((v) => v.tipo).join(", ") || "nenhuma"}), {d.os.itens.length} item(ns), {d.os.avaliacao ? "avaliação registrada" : "sem avaliação"}.
                  </div>
                  {d.decisao && <div className="mt-1 rounded bg-superficie-2 p-2 text-sm">Decisão: {d.decisao}</div>}
                </div>
                <Etiqueta cor={d.status === "aberta" ? "red" : "green"}>{d.status}</Etiqueta>
              </div>
              {d.status === "aberta" && (
                <form action={resolverDisputaAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="disputa_id" value={d.id} />
                  <div className="min-w-64 flex-1"><Campo rotulo="Decisão (texto para as partes)"><input name="decisao" required className={classeInput} /></Campo></div>
                  <Campo rotulo="Efeito no pagamento">
                    <select name="efeito" className={classeInput}>
                      <option value="nenhum">Nenhum</option>
                      <option value="liberar">Liberar ao prestador (conclui a OS)</option>
                      <option value="estornar">Estornar ao cliente (cancela a OS)</option>
                    </select>
                  </Campo>
                  <Botao>Resolver</Botao>
                </form>
              )}
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
