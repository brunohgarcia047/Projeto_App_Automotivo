import Link from "next/link";
import { vistoriasDiarias } from "@/lib/frota-pm";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr } from "@/lib/orcamento";
import { TIPO_VISTORIA_FROTA_LABEL } from "@/lib/frota-tipos";
import { Cartao, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function VistoriasDiariasPage(props: PageProps<"/frota/vistorias-diarias">) {
  const ctx = await exigirFrota({ modulo: "turno" });
  const sp = await props.searchParams;
  const dias = typeof sp.dias === "string" && [1, 3, 7].includes(Number(sp.dias)) ? Number(sp.dias) : 3;
  const linhas = vistoriasDiarias(ctx.frota.id, dias);
  const comProblema = linhas.filter((l) => l.problemas.length > 0 || l.vistoria.observacoes).length;
  return (
    <>
      <Titulo sub="Lista por viatura e por turno, com o policial, as fotos, o km e o relato. Os relatos com problema ficam no topo.">Vistorias diárias</Titulo>
      <div className="mb-4 flex gap-2 text-sm">
        {[1, 3, 7].map((d) => <Link key={d} href={`/frota/vistorias-diarias?dias=${d}`} className={`rounded-full px-3 py-1 ${dias === d ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}>{d === 1 ? "Hoje" : `${d} dias`}</Link>)}
        <span className="ml-2 self-center text-xs text-texto-suave">{linhas.length} vistorias · {comProblema} com problema</span>
      </div>
      {linhas.length === 0 ? <Vazio>Nenhuma vistoria no período.</Vazio> : (
        <div className="space-y-2">
          {linhas.map(({ vistoria: v, veiculo, problemas }) => {
            const alerta = problemas.length > 0 || !!v.observacoes;
            return (
              <Cartao key={v.id} className={alerta ? "border-amber-400/60" : ""}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/frota/veiculos/${veiculo.id}`} className="text-lg font-bold text-primaria hover:underline">{veiculo.placa}</Link>{" "}
                    <span className="text-sm text-texto-suave">{veiculo.marca} {veiculo.modelo}</span>
                    <div className="text-xs text-texto-suave">{TIPO_VISTORIA_FROTA_LABEL[v.tipo]} · {v.autor} · {dataHoraBr(v.data)} · {v.km.toLocaleString("pt-BR")} km</div>
                  </div>
                  <div className="flex gap-1">
                    {v.fotos === 1 && <Etiqueta cor="green">fotos</Etiqueta>}
                    {alerta ? <Etiqueta cor="amber">com problema</Etiqueta> : <Etiqueta cor="green">sem problema</Etiqueta>}
                  </div>
                </div>
                {problemas.length > 0 && <div className="mt-1 text-xs text-red-400">Itens com problema: {problemas.join("; ")}</div>}
                {v.observacoes && <div className="mt-1 text-sm">Relato: {v.observacoes}</div>}
              </Cartao>
            );
          })}
        </div>
      )}
    </>
  );
}
