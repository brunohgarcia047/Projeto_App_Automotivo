import { listarPrestadoresRanqueados, obterCliente } from "@/lib/repo";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo } from "@/components/ui";
import { PESOS_RANKING, fatoresRanking } from "@/lib/ranking";
import { RankingSimulado } from "@/components/RankingSimulado";

export default async function RankingAdminPage() {
  // Usa o primeiro cliente como referência de localização.
  const referencia = obterCliente(1)!;
  const lista = listarPrestadoresRanqueados(referencia, undefined, "ranking");

  const somaValor = new Map<string, { s: number; n: number }>();
  for (const p of lista) { const x = somaValor.get(p.categoria) ?? { s: 0, n: 0 }; x.s += p.valor_hora; x.n++; somaValor.set(p.categoria, x); }
  const linhas = lista.map((p) => {
    const m = somaValor.get(p.categoria)!;
    return {
      id: p.id, nome: p.nome, categoria: CATEGORIAS[p.categoria], atual: p.pontuacao,
      f: fatoresRanking({ mediaAvaliacao: p.stats.mediaAvaliacao, distanciaKm: p.distancia, tempoRespostaMin: p.tempo_resposta_min, taxaAceitacao: p.stats.taxaAceitacao, valorHora: p.valor_hora, valorHoraMedioCategoria: m.n ? m.s / m.n : 0, novo: p.novo === 1, atrasos: p.stats.atrasados, agendaAberta: p.agenda_aberta === 1 }),
    };
  });

  return (
    <>
      <Titulo sub={`Distâncias a partir de ${referencia.nome}`}>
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
      <div className="mt-6"><RankingSimulado linhas={linhas} pesosAtuais={PESOS_RANKING} /></div>
    </>
  );
}
