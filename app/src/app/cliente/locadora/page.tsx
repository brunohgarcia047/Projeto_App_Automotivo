import { carrosDoProprietario, extratoProprietario, obterProprietario } from "@/lib/frota-locacao";
import { obterFrotista } from "@/lib/frota";
import { exigirSessao } from "@/lib/sessao";
import { proprietarioDoCliente } from "@/lib/acesso";
import { redirect } from "next/navigation";
import { dataBr, moeda } from "@/lib/orcamento";
import { Cartao, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

// Perfil do proprietário: só consulta. Sem localização, sem dados dos motoristas e sem dados da operação.
export default async function MeusCarrosNaLocadora() {
  const s = await exigirSessao("cliente");
  const achado = proprietarioDoCliente(s.id);
  const p = achado ? obterProprietario(achado.id) : undefined;
  if (!p) redirect("/cliente");
  const f = obterFrotista(p.frotista_id)!;
  const carros = carrosDoProprietario(p.id);
  const semanas = extratoProprietario(p.id, 4);
  return (
    <>
      <Titulo sub="Consulta dos seus carros e do extrato semanal. Você não vê localização, motoristas nem dados da operação.">Meus carros e faturamento · {f.nome}</Titulo>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {carros.map((c) => (
          <Cartao key={c.id}>
            <div className="flex items-start justify-between"><div><div className="text-lg font-semibold">{c.marca} {c.modelo} {c.ano}</div><div className="text-xs text-texto-suave">{c.placa}</div></div><Etiqueta cor="primaria">{moeda(c.valor_semanal)}/semana</Etiqueta></div>
          </Cartao>
        ))}
      </div>
      <Subtitulo>Extrato semanal</Subtitulo>
      <div className="space-y-4">
        {semanas.map((w) => (
          <Cartao key={w.semana}>
            <div className="mb-2 flex items-center justify-between"><div className="font-semibold">Semana de {dataBr(w.semana)} a {dataBr(w.fim)}</div><div className="text-lg font-bold text-primaria">Líquido {moeda(w.total)}</div></div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Carro</th><th className="py-1 text-right">Aluguel da semana</th><th className="py-1 text-right">- Comissão ({Math.round(f.comissao_pct * 100)}%)</th><th className="py-1 text-right">- Manutenções</th><th className="py-1 text-right">- Taxa fixa</th><th className="py-1 text-right">Líquido</th></tr></thead>
              <tbody className="divide-y divide-borda">
                {w.linhas.map((l) => (
                  <tr key={l.placa}>
                    <td className="py-2">{l.placa} <span className="text-xs text-texto-suave">{l.modelo}{!l.alugado && " · sem aluguel nesta semana"}</span></td>
                    <td className="py-2 text-right">{moeda(l.aluguel)}</td>
                    <td className="py-2 text-right">{moeda(l.comissao)}</td>
                    <td className="py-2 text-right">{moeda(l.manutencoes)}</td>
                    <td className="py-2 text-right">{moeda(l.taxaFixa)}</td>
                    <td className="py-2 text-right font-semibold">{moeda(l.liquido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        ))}
      </div>
    </>
  );
}
