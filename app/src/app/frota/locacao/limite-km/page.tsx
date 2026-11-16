import Link from "next/link";
import { alertaOleo, fechamentoExcedente, obrigacoesDoVeiculo } from "@/lib/frota-locacao";
import { listarVeiculosFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { moeda } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Cartao, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

export default async function LimiteKmPage() {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const f = ctx.frota;
  const fech = fechamentoExcedente(f.id);
  const veiculos = listarVeiculosFrota(f.id);
  const totalExcedente = fech.reduce((s, x) => s + x.resumo.custoExcedente, 0);
  return (
    <>
      <Titulo sub={`Limite mensal: ${f.limite_km_mensal.toLocaleString("pt-BR")} km`}>
        Limite de km e troca de óleo
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/limite-km" />
      <Cartao className="mb-6">
        <div className="mb-2 flex items-center justify-between"><Subtitulo>Excedente do mês</Subtitulo><Etiqueta cor={totalExcedente > 0 ? "red" : "green"}>total: {moeda(totalExcedente)}</Etiqueta></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Motorista</th><th className="py-1">Carro</th><th className="py-1 text-right">Km no mês</th><th className="py-1 text-right">Falta</th><th className="py-1 text-right">Previsão do mês</th><th className="py-1 text-right">Excedente</th><th className="py-1 text-right">A cobrar</th></tr></thead>
          <tbody className="divide-y divide-borda">
            {fech.map(({ contrato: c, resumo: r }) => (
              <tr key={c.id}>
                <td className="py-2">{c.cliente.nome}</td>
                <td className="py-2">{c.veiculo.placa}</td>
                <td className="py-2 text-right">{r.kmMes.toLocaleString("pt-BR")} {r.nivel > 0 && <Etiqueta cor={r.nivel === 3 ? "red" : "amber"}>{r.nivel === 1 ? "aviso 1" : r.nivel === 2 ? "aviso 2" : "excedeu"}</Etiqueta>}</td>
                <td className="py-2 text-right">{r.falta.toLocaleString("pt-BR")}{r.diasParaLimite !== null ? ` (~${r.diasParaLimite} d)` : ""}</td>
                <td className="py-2 text-right">{r.previsaoMes.toLocaleString("pt-BR")}</td>
                <td className="py-2 text-right">{r.excedente.toLocaleString("pt-BR")} km</td>
                <td className="py-2 text-right font-semibold">{moeda(r.custoExcedente)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>
      <Cartao>
        <Subtitulo>Troca de óleo e obrigações</Subtitulo>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Carro</th><th className="py-1 text-right">Rodado desde a troca</th><th className="py-1">Óleo</th><th className="py-1">Km semanal</th><th className="py-1">Vistoria mensal</th></tr></thead>
          <tbody className="divide-y divide-borda">
            {veiculos.map((v) => {
              const o = alertaOleo(v, f);
              const ob = obrigacoesDoVeiculo(v.id);
              return (
                <tr key={v.id}>
                  <td className="py-2"><Link href={`/frota/veiculos/${v.id}`} className="text-primaria hover:underline">{v.placa}</Link> <span className="text-xs text-texto-suave">{v.modelo}</span></td>
                  <td className="py-2 text-right">{o.rodado.toLocaleString("pt-BR")} km</td>
                  <td className="py-2">{o.administrativo ? <Etiqueta cor="red">passou {o.excesso} km: alerta ao administrativo</Etiqueta> : o.motorista ? <Etiqueta cor="amber">aviso ao motorista (faltam {o.faltam} km)</Etiqueta> : <Etiqueta cor="green">ok</Etiqueta>}</td>
                  <td className="py-2 text-xs">{ob.diasKm >= 900 ? "sem registro" : `há ${ob.diasKm} d`} {ob.avisoLocadoraKm ? <Etiqueta cor="red">aviso à locadora</Etiqueta> : ob.lembreteKm ? <Etiqueta cor="amber">lembrete</Etiqueta> : null}</td>
                  <td className="py-2 text-xs">{ob.diasVistoria >= 900 ? "sem registro" : `há ${ob.diasVistoria} d`} {ob.avisoLocadoraVistoria ? <Etiqueta cor="red">aviso à locadora</Etiqueta> : ob.lembreteVistoria ? <Etiqueta cor="amber">lembrete</Etiqueta> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
