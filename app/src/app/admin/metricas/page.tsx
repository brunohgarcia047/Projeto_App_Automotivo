import { metricasQualidade } from "@/lib/repo";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo } from "@/components/ui";

export default async function MetricasPage() {
  const lista = metricasQualidade();
  return (
    <>
      <Titulo sub="Ranking, eficiência pelo cronômetro, retificações frequentes e alertas de serviço desnecessário. Monitoramento educa antes de punir; punição exige revisão humana e direito de defesa.">
        Métricas de qualidade
      </Titulo>
      <Cartao>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-texto-suave">
            <tr><th className="py-1">Prestador</th><th className="py-1">Categoria</th><th className="py-1">Avaliação</th><th className="py-1">Aceitação</th><th className="py-1">Eficiência</th><th className="py-1">Retificações</th><th className="py-1">Atrasos</th><th className="py-1">Alertas</th></tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {lista.map((m) => (
              <tr key={m.prestador.id} className={m.alertas.length ? "bg-amber-400/5" : ""}>
                <td className="py-2 font-medium">{m.prestador.nome}</td>
                <td className="py-2 text-xs text-texto-suave">{CATEGORIAS[m.prestador.categoria]}</td>
                <td className="py-2"><Estrelas nota={m.stats.mediaAvaliacao} /></td>
                <td className="py-2">{m.stats.taxaAceitacao === null ? "-" : `${Math.round(m.stats.taxaAceitacao * 100)}%`}</td>
                <td className="py-2">{m.stats.eficiencia === null ? "-" : `${m.stats.eficiencia}x`}</td>
                <td className="py-2">{m.stats.retificacoes}</td>
                <td className="py-2">{m.stats.atrasados}</td>
                <td className="py-2"><div className="flex flex-wrap gap-1">{m.alertas.length ? m.alertas.map((a) => <Etiqueta key={a} cor="amber">{a}</Etiqueta>) : <Etiqueta cor="green">ok</Etiqueta>}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
