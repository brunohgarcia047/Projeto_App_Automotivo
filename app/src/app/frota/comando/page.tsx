import Link from "next/link";
import { salvarContatoMecanicoAction } from "@/actions/frota-pm";
import { custosDaFrota } from "@/lib/frota";
import { previsaoAnual, resumoComando, tempoParado } from "@/lib/frota-pm";
import { exigirFrota } from "@/lib/sessao-frota";
import { moeda } from "@/lib/orcamento";
import { STATUS_VEICULO_LABEL, type StatusVeiculoFrota } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Estatistica, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Painel do comando: só consulta, sem aprovações.
export default async function ComandoPage(props: PageProps<"/frota/comando">) {
  const ctx = await exigirFrota({ modulo: "comando" });
  const sp = await props.searchParams;
  const r = resumoComando(ctx.frota);
  const parados = tempoParado(ctx.frota.id);
  const prev = previsaoAnual(ctx.frota);
  const custos = custosDaFrota(ctx.frota).sort((a, b) => b.total - a.total);
  const podeEditar = ctx.usuario.papel === "comando" || ctx.perm.gestao;
  return (
    <>
      <Titulo sub="Consulta do comando. A previsão anual serve para pedir a verba ao governo. O app não substitui a licitação.">Painel do comando</Titulo>
      {sp.contato && <Aviso tipo="sucesso">Contato do mecânico atualizado. O botão PANE passa a usar o novo número.</Aviso>}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Estatistica rotulo="Viaturas" valor={r.total} destaque />
        <Estatistica rotulo="Verde" valor={r.porCor.verde} />
        <Estatistica rotulo="Amarelo" valor={r.porCor.amarelo} />
        <Estatistica rotulo="Vermelho" valor={r.porCor.vermelho} />
        <Estatistica rotulo="Cinza (licitação)" valor={r.porCor.cinza} />
        <Estatistica rotulo="Policiais ativos" valor={`${r.policiaisAtivos} (${r.policiaisPendentes} sem acesso)`} />
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(STATUS_VEICULO_LABEL) as StatusVeiculoFrota[]).map((s) => <Cartao key={s} className="py-3"><div className="text-xs text-texto-suave">{STATUS_VEICULO_LABEL[s]}</div><div className="text-xl font-bold">{r.porStatus[s] ?? 0}</div></Cartao>)}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Tempo parado por viatura e etapa</Subtitulo>
          {parados.length === 0 ? <p className="text-sm text-texto-suave">Nenhuma viatura parada.</p> : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Viatura</th><th className="py-1">Etapa em que travou</th><th className="py-1 text-right">Agora</th><th className="py-1 text-right">90 dias</th></tr></thead>
              <tbody className="divide-y divide-borda">
                {parados.map((p) => (
                  <tr key={p.veiculo.id} className={p.diasAtual >= 30 ? "bg-red-500/10" : ""}>
                    <td className="py-2"><Link href={`/frota/veiculos/${p.veiculo.id}`} className="font-semibold text-primaria hover:underline">{p.veiculo.placa}</Link> <span className="text-xs text-texto-suave">{p.veiculo.modelo}</span></td>
                    <td className="py-2 text-xs">{p.etapa}</td>
                    <td className="py-2 text-right font-semibold">{p.diasAtual} d</td>
                    <td className="py-2 text-right">{p.diasTotal90} d</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Cartao>
        <Cartao>
          <Subtitulo>Previsão anual de manutenções (próximos 12 meses)</Subtitulo>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Item</th><th className="py-1 text-right">Quantidade</th><th className="py-1 text-right">Custo unitário</th><th className="py-1 text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-borda">
              {prev.itens.map((i) => <tr key={i.item}><td className="py-2">{i.item}</td><td className="py-2 text-right">{i.quantidade}</td><td className="py-2 text-right">{moeda(i.custoUnitario)}</td><td className="py-2 text-right">{moeda(i.total)}</td></tr>)}
            </tbody>
          </table>
          <div className="mt-2 flex justify-between border-t border-borda pt-2 text-base font-semibold"><span>Verba estimada para {prev.viaturas} viaturas</span><span className="text-primaria">{moeda(prev.total)}</span></div>
          <p className="mt-1 text-xs text-texto-suave">Calculada pela média de km por dia de cada viatura e pelo plano de manutenção (Manutenções futuras).</p>
        </Cartao>
        <Cartao>
          <Subtitulo>Prontuário e custo total por viatura</Subtitulo>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-borda">
              {custos.map((c) => <tr key={c.veiculo.id}><td className="py-1"><Link href={`/frota/veiculos/${c.veiculo.id}`} className="text-primaria hover:underline">{c.veiculo.placa}</Link> <span className="text-xs text-texto-suave">{c.veiculo.modelo}</span></td><td className="py-1 text-right">{moeda(c.total)}</td></tr>)}
            </tbody>
          </table>
        </Cartao>
        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Contato do mecânico (botão PANE)</Subtitulo>
            <p className="mb-2 text-sm">Atual: <span className="font-semibold">{ctx.frota.contato_mecanico || "não definido"}</span></p>
            {podeEditar ? (
              <form action={salvarContatoMecanicoAction} className="flex items-end gap-2"><div className="flex-1"><Campo rotulo="Novo número"><input name="contato" className={classeInput} placeholder="(47) 99999-0000" /></Campo></div><Botao variante="secundario">Alterar</Botao></form>
            ) : null}
          </Cartao>
          <Cartao>
            <Subtitulo>Atalhos</Subtitulo>
            <ul className="space-y-1 text-sm"><li><Link href="/frota/policiais" className="text-primaria hover:underline">Cadastro de policiais (planilha), ativação e desativação</Link></li><li><Link href="/frota/busca" className="text-primaria hover:underline">Busca por viatura, data e hora</Link></li><li><Link href="/frota/painel" className="text-primaria hover:underline">Quadro das viaturas</Link></li></ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
