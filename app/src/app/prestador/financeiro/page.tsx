import Link from "next/link";
import { novaContaPagar, pagarContaAction } from "@/actions/prestador";
import { diaMaisFraco, resumoFinanceiro } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Estatistica, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default async function FinanceiroPage(props: PageProps<"/prestador/financeiro">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const r = resumoFinanceiro(s.id);
  const cfg = obterConfig();
  const fraco = diaMaisFraco(s.id);
  const maxDia = Math.max(1, ...r.porDia);
  const hoje = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`Mês ${r.mes}. Peças são pagas direto à autopeça e não entram aqui. Nota fiscal de serviço emitida automaticamente ao fechar a OS (simulado).`}>
        Faturamento e financeiro
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Estatistica rotulo="Entradas do mês (mão de obra e margem)" valor={moeda(r.entradas)} destaque />
        <Estatistica rotulo="Saídas do mês (contas)" valor={moeda(r.saidas)} />
        <Estatistica rotulo="Lucro" valor={moeda(r.lucro)} />
        <Estatistica rotulo="A receber" valor={moeda(r.aReceber.reduce((a, b) => a + b.valor, 0))} />
        <Estatistica rotulo={`Comissões do app (${Math.round(Number(cfg.taxa_app_indicacao) * 100)}% / ${Math.round(Number(cfg.taxa_app_cliente) * 100)}%)`} valor={moeda(r.comissoes)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Contas a receber (OS pagas pelo app)</Subtitulo>
            {r.aReceber.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum valor a receber.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">OS</th><th className="py-1">Cliente</th><th className="py-1">Crédito em</th><th className="py-1 text-right">Valor</th><th></th></tr></thead>
                <tbody className="divide-y divide-borda">
                  {r.aReceber.map((x) => (
                    <tr key={x.os.id}>
                      <td className="py-2"><Link href={`/prestador/os/${x.os.id}`} className="text-primaria hover:underline">#{x.os.id}</Link></td>
                      <td className="py-2">{x.os.cliente.nome}</td>
                      <td className="py-2">{dataBr(x.credito)}</td>
                      <td className="py-2 text-right">{moeda(x.valor)}</td>
                      <td className="py-2 text-right"><button className="rounded border border-borda px-2 py-0.5 text-xs text-texto-suave" type="button" title="Antecipação via gateway (próxima versão)">Antecipar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-2 text-xs text-texto-suave">Antecipação só com recurso do gateway ou parceira financeira, nunca dinheiro do app.</p>
          </Cartao>

          <Cartao>
            <Subtitulo>Contas a pagar</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {r.contas.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2">
                  <span>
                    {c.descricao} <span className="text-xs text-texto-suave">vence {dataBr(c.vencimento)}</span>
                    {!c.pago && c.vencimento <= hoje && <Etiqueta cor="red">vencida</Etiqueta>}
                    {!c.pago && c.vencimento > hoje && c.vencimento <= new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10) && <Etiqueta cor="amber">vence em breve</Etiqueta>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={c.pago ? "text-texto-suave line-through" : ""}>{moeda(c.valor)}</span>
                    {!c.pago && (
                      <form action={pagarContaAction}><input type="hidden" name="conta_id" value={c.id} /><button className="rounded border border-borda px-2 py-0.5 text-xs">pagar</button></form>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <form action={novaContaPagar} className="mt-3 grid gap-2 sm:grid-cols-4">
              <Campo rotulo="Descrição"><input name="descricao" className={classeInput} placeholder="Aluguel, luz, peças..." /></Campo>
              <Campo rotulo="Valor"><input name="valor" type="number" step="0.01" className={classeInput} /></Campo>
              <Campo rotulo="Vencimento"><input name="vencimento" type="date" className={classeInput} /></Campo>
              <div className="flex items-end"><Botao variante="secundario" className="w-full">Adicionar</Botao></div>
            </form>
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Serviços concluídos por dia da semana</Subtitulo>
            <div className="flex h-28 items-end gap-1">
              {r.porDia.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`w-full rounded-t ${i === DIAS.findIndex((d) => d.toLowerCase().startsWith(fraco.dia.slice(0, 3))) ? "bg-amber-400" : "bg-primaria"}`} style={{ height: `${Math.max(4, (v / maxDia) * 90)}px` }} />
                  <span className="text-[10px] text-texto-suave">{DIAS[i]}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg bg-primaria/10 p-2 text-xs">
              <span className="font-semibold">Sugestão do app:</span> {fraco.dia} tem pouco movimento ({fraco.quantidade} OS). Criar uma promoção de troca de óleo para esse dia?
              <Link href="/prestador/promocoes" className="ml-1 text-primaria underline">Criar com um toque</Link>
            </div>
          </Cartao>
          <Cartao>
            <Subtitulo>Relatórios</Subtitulo>
            <p className="text-sm text-texto-suave">{r.concluidasMes} OS concluídas no mês. Relatório para o contador e aba contábil entram depois da conversa com o contador.</p>
          </Cartao>
        </div>
      </div>
    </>
  );
}
