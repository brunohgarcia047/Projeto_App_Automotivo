import Link from "next/link";
import { listarTodasOS, resumoAdmin } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { calcularOrcamento, dataBr, moeda } from "@/lib/orcamento";
import { PAGAMENTO_LABEL, TIPO_OS_LABEL } from "@/lib/tipos";
import { Cartao, Estatistica, Etiqueta, EtiquetaStatus, Subtitulo, Titulo } from "@/components/ui";

export default async function AdminHome() {
  const r = resumoAdmin();
  const cfg = obterConfig();
  const ordens = listarTodasOS();
  const concluidas = ordens.filter((o) => o.status === "concluida");
  const receitaApp = concluidas.reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).taxaApp, 0);
  const faturamento = concluidas.reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).total, 0);
  const retido = ordens.filter((o) => o.pagamento === "retido").reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { incluirRetificacao: false, desconto: o.desconto }).total, 0);
  const porMes = new Map<string, number>();
  for (const o of concluidas) porMes.set(o.atualizado_em.slice(0, 7), (porMes.get(o.atualizado_em.slice(0, 7)) ?? 0) + 1);
  const meses = [...porMes.entries()].sort();
  const maxMes = Math.max(1, ...meses.map(([, v]) => v));

  return (
    <>
      <Titulo sub="Painel geral: clientes, prestadores, OS do dia, faturamento, comissões, Premium. Valores retidos ficam no gateway; o app só instrui a liberação.">
        Painel geral
      </Titulo>
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Estatistica rotulo="Clientes" valor={r.clientes} />
        <Estatistica rotulo={`Premium (${moeda(Number(cfg.preco_premium_mes))}/mês)`} valor={`${r.premium} · ${moeda(r.premium * Number(cfg.preco_premium_mes))}`} />
        <Estatistica rotulo="Prestadores" valor={r.prestadores} />
        <Estatistica rotulo="OS do dia" valor={r.osHoje} destaque />
        <Estatistica rotulo="Faturamento (OS concluídas)" valor={moeda(faturamento)} />
        <Estatistica rotulo="Comissões do app" valor={moeda(receitaApp)} destaque />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/aprovacoes"><Etiqueta cor={r.categoriasEmAnalise + r.campanhasPendentes ? "amber" : "zinc"}>Aprovações pendentes: {r.categoriasEmAnalise + r.campanhasPendentes}</Etiqueta></Link>
        <Link href="/admin/disputas"><Etiqueta cor={r.disputasAbertas ? "red" : "zinc"}>Disputas abertas: {r.disputasAbertas}</Etiqueta></Link>
        <Etiqueta>Pagamentos retidos: {r.retidos} ({moeda(retido)})</Etiqueta>
        <Etiqueta>Leilões abertos: {r.chamadasAbertas}</Etiqueta>
        <Etiqueta>Anúncios ativos: {r.anunciosAtivos}</Etiqueta>
        <Etiqueta>Avaliações: {r.avaliacoes}</Etiqueta>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao>
          <Subtitulo>OS concluídas por mês</Subtitulo>
          <div className="flex h-32 items-end gap-2">
            {meses.map(([m, v]) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs">{v}</span>
                <div className="w-full rounded-t bg-primaria" style={{ height: `${(v / maxMes) * 90}px` }} />
                <span className="text-[10px] text-texto-suave">{m}</span>
              </div>
            ))}
          </div>
        </Cartao>
        <Cartao className="lg:col-span-2">
          <Subtitulo>Benefícios (pontos internos)</Subtitulo>
          <p className="text-sm text-texto-suave">
            Os pontos são métrica interna do lucro gerado por cliente. A central de negociação com parceiros ociosos sugeridos pela IA entra na próxima versão.
            Hoje a Home sugere promoções em dias fracos para os prestadores e o cliente vê só quanto economizou.
          </p>
        </Cartao>
      </div>

      <div className="mt-6">
        <Subtitulo>Todas as ordens de serviço</Subtitulo>
        <Cartao>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave">
              <tr><th className="py-1">OS</th><th className="py-1">Cliente</th><th className="py-1">Prestador</th><th className="py-1">Serviço</th><th className="py-1">Tipo</th><th className="py-1">Data</th><th className="py-1">Pagamento</th><th className="py-1">Status</th><th className="py-1 text-right">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {ordens.map((o) => {
                const total = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).total;
                return (
                  <tr key={o.id}>
                    <td className="py-2">#{o.id}</td>
                    <td className="py-2">{o.cliente.nome}</td>
                    <td className="py-2">{o.prestador.nome}</td>
                    <td className="py-2">{o.servico?.nome ?? o.descricao.slice(0, 30)}</td>
                    <td className="py-2"><Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta></td>
                    <td className="py-2">{dataBr(o.data_agendada)}</td>
                    <td className="py-2 text-xs">{PAGAMENTO_LABEL[o.pagamento]}</td>
                    <td className="py-2"><EtiquetaStatus status={o.status} /></td>
                    <td className="py-2 text-right">{o.itens.length ? moeda(total) : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Cartao>
      </div>
    </>
  );
}
