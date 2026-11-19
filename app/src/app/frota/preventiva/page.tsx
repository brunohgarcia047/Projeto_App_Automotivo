import Link from "next/link";
import { criarItemPlanoAction } from "@/actions/frota";
import { listarPlano, listarVeiculosFrota, mediaKmDia, previsoesVeiculo } from "@/lib/frota";
import { modeloUnico } from "@/lib/referencia";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";
import { Tabela } from "@/components/Tabela";

// Preventiva pela média de km por dia. Com a preventiva antecipada ligada (órgão público),
// a data do pedido já desconta o prazo de liberação (ex.: licitação).
export default async function PreventivaPage(props: PageProps<"/frota/preventiva">) {
  const ctx = await exigirFrota({ modulo: "km" });
  const sp = await props.searchParams;
  const antecipada = ctx.modulos.includes("preventiva_antecipada");
  const veiculos = listarVeiculosFrota(ctx.frota.id);
  const linhas = veiculos.flatMap((v) => previsoesVeiculo(v, ctx.frota).map((p) => ({ v, p, media: mediaKmDia(v.id) })));
  const ordem = { pedir_agora: 0, em_breve: 1, ok: 2 } as const;
  linhas.sort((a, b) => ordem[a.p.situacao] - ordem[b.p.situacao] || (a.p.dataPedido ?? "9999").localeCompare(b.p.dataPedido ?? "9999"));
  const plano = listarPlano(ctx.frota.id);
  return (
    <>
      <Titulo>
        {antecipada ? "Manutenções futuras" : "Preventiva"}
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="lg:col-span-2">
          <Tabela colunas={["Veículo", "Item", ["Km alvo", "d"], ["Faltam", "d"], "Previsto", antecipada && "Fazer o pedido até", ""]}>
              {linhas.filter((l) => l.p.dataPrevista).map(({ v, p }) => (
                <tr key={`${v.id}-${p.item}`} className={p.situacao === "pedir_agora" ? "bg-red-500/10" : p.situacao === "em_breve" ? "bg-amber-400/10" : ""}>
                  <td className="py-2"><Link href={`/frota/veiculos/${v.id}`} className="text-primaria hover:underline">{v.placa}</Link> <span className="text-xs text-texto-suave">{v.modelo}</span></td>
                  <td className="py-2">{p.item}</td>
                  <td className="py-2 text-right">{p.alvoKm.toLocaleString("pt-BR")}</td>
                  <td className="py-2 text-right">{p.kmFaltam.toLocaleString("pt-BR")} km{p.diasAteAlvo !== null ? ` (${p.diasAteAlvo} d)` : ""}</td>
                  <td className="py-2">{p.dataPrevista ? dataBr(p.dataPrevista) : "-"}</td>
                  {antecipada && <td className="py-2">{p.dataPedido ? dataBr(p.dataPedido) : "-"}</td>}
                  <td className="py-2 text-right">{p.situacao === "pedir_agora" ? <Etiqueta cor="red">{antecipada ? "pedir agora" : "agendar"}</Etiqueta> : p.situacao === "em_breve" ? <Etiqueta cor="amber">em breve</Etiqueta> : null}</td>
                </tr>
              ))}
            </Tabela>
        </Cartao>
        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Plano de manutenção</Subtitulo>
            <ul className="space-y-1 text-sm">{plano.map((p) => <li key={p.id} className="flex justify-between"><span>{p.item}</span><span className="text-xs text-texto-suave">a cada {p.intervalo_km.toLocaleString("pt-BR")} km{ctx.perm.financeiro || antecipada ? ` · ${moeda(p.custo_estimado)}` : ""}</span></li>)}</ul>
            {ctx.perm.gestao && (
              <form action={criarItemPlanoAction} className="mt-3 space-y-2 border-t border-borda pt-3">
                <Campo rotulo="Item"><input name="item" required className={classeInput} /></Campo>
                <div className="grid grid-cols-2 gap-2">
                  <Campo rotulo="A cada (km)"><input name="intervalo_km" type="number" min={1} required className={classeInput} /></Campo>
                  <Campo rotulo="Custo estimado"><input name="custo" type="number" className={classeInput} /></Campo>
                </div>
                <Botao variante="secundario" className="w-full">Adicionar item</Botao>
              </form>
            )}
          </Cartao>
          <Cartao>
            <Subtitulo>Intervalo de óleo por modelo</Subtitulo>
            <ul className="space-y-0.5 text-xs">
              {[...new Map(veiculos.map((v) => [`${v.marca} ${v.modelo}`, v])).values()].map((v) => {
                const m = modeloUnico(v.marca, v.modelo, v.ano);
                return <li key={v.id} className="flex justify-between"><span>{v.marca} {v.modelo}</span><span className="text-texto-suave">{m?.revisao_km ? `${m.revisao_km.toLocaleString("pt-BR")} km (montadora)` : `${ctx.frota.intervalo_oleo_km.toLocaleString("pt-BR")} km (padrão da empresa)`}</span></li>;
              })}
            </ul>
          </Cartao>
          <Cartao>
            <Subtitulo>Média de km por dia</Subtitulo>
            <ul className="space-y-0.5 text-xs">{veiculos.map((v) => <li key={v.id} className="flex justify-between"><span>{v.placa}</span><span className="text-texto-suave">{mediaKmDia(v.id) ?? "-"} km/dia</span></li>)}</ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
