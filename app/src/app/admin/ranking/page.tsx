import { listarPrestadoresRanqueados, obterCliente } from "@/lib/repo";
import { PESOS_RANKING } from "@/lib/ranking";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo } from "@/components/ui";

export default async function RankingAdminPage() {
  // Usa o primeiro cliente como referência de localização.
  const referencia = obterCliente(1)!;
  const lista = listarPrestadoresRanqueados(referencia, undefined, "ranking");

  return (
    <>
      <Titulo
        sub={`Pesos atuais: avaliação ${PESOS_RANKING.avaliacao}, proximidade ${PESOS_RANKING.proximidade}, tempo de resposta ${PESOS_RANKING.tempoResposta}, aceitação ${PESOS_RANKING.aceitacao}, preço ${PESOS_RANKING.preco}; cada entrega atrasada desconta ${PESOS_RANKING.penalidadeAtraso}. O prestador nunca vê esta fórmula; punição por algoritmo exige revisão humana. Distâncias a partir de ${referencia.nome}.`}
      >
        Ranking dos prestadores
      </Titulo>
      <Cartao>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-texto-suave">
            <tr>
              <th className="py-1">#</th>
              <th className="py-1">Prestador</th>
              <th className="py-1">Categoria</th>
              <th className="py-1">Avaliação</th>
              <th className="py-1">Distância</th>
              <th className="py-1">Resposta</th>
              <th className="py-1">Aceitação</th>
              <th className="py-1">Atrasos</th>
              <th className="py-1">Valor/h</th>
              <th className="py-1 text-right">Pontos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {lista.map((p, i) => (
              <tr key={p.id}>
                <td className="py-2">{i + 1}</td>
                <td className="py-2">
                  {p.nome} {p.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}{" "}
                  {p.novo === 1 && <Etiqueta cor="green">Novo</Etiqueta>}
                </td>
                <td className="py-2">{CATEGORIAS[p.categoria]}</td>
                <td className="py-2"><Estrelas nota={p.stats.mediaAvaliacao} /></td>
                <td className="py-2">{p.distancia} km</td>
                <td className="py-2">{p.tempo_resposta_min} min</td>
                <td className="py-2">{p.stats.taxaAceitacao === null ? "-" : `${Math.round(p.stats.taxaAceitacao * 100)}%`}</td>
                <td className="py-2">{p.stats.atrasados}</td>
                <td className="py-2">{p.valor_hora ? moeda(p.valor_hora) : "-"}</td>
                <td className="py-2 text-right font-semibold">{p.pontuacao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
