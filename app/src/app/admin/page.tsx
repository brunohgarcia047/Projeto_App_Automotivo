import Link from "next/link";
import { listarTodasOS, resumoAdmin } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { funilOS, saudeOperacao } from "@/lib/admin-analise";
import { calcularOrcamento, dataBr, moeda } from "@/lib/orcamento";
import { PAGAMENTO_LABEL, STATUS_LABEL, TIPO_OS_LABEL, type StatusOS } from "@/lib/tipos";
import { Cartao, Estatistica, Etiqueta, EtiquetaStatus, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function AdminHome(props: PageProps<"/admin">) {
  const sp = await props.searchParams;
  const r = resumoAdmin();
  const cfg = obterConfig();
  const todas = listarTodasOS();
  const concluidas = todas.filter((o) => o.status === "concluida");
  const receitaApp = concluidas.reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).taxaApp, 0);
  const faturamento = concluidas.reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).total, 0);
  const retido = todas.filter((o) => o.pagamento === "retido").reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { incluirRetificacao: false, desconto: o.desconto }).total, 0);
  const porMes = new Map<string, number>();
  for (const o of concluidas) porMes.set(o.atualizado_em.slice(0, 7), (porMes.get(o.atualizado_em.slice(0, 7)) ?? 0) + 1);
  const meses = [...porMes.entries()].sort();
  const maxMes = Math.max(1, ...meses.map(([, v]) => v));
  const funil = funilOS();
  const saude = saudeOperacao();

  // Filtros da lista de OS (só mudam o que aparece, não os dados).
  const status = typeof sp.status === "string" && sp.status in STATUS_LABEL ? (sp.status as StatusOS) : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const ordens = todas.filter((o) => (!status || o.status === status) && (!q || `${o.id} ${o.cliente.nome} ${o.prestador.nome} ${o.servico?.nome ?? o.descricao}`.toLowerCase().includes(q)));
  const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

  return (
    <>
      <Titulo>Painel geral</Titulo>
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
        <Cartao>
          <Subtitulo>Funil das OS</Subtitulo>
          <div className="space-y-2">
            {funil.map((f, i) => (
              <div key={f.etapa}>
                <div className="flex justify-between text-sm"><span>{f.etapa}</span><span className="font-semibold">{f.n}</span></div>
                <div className="mt-1 h-2 rounded bg-superficie-2"><div className={`h-2 rounded ${i === 2 ? "bg-primaria" : "bg-texto"}`} style={{ width: `${funil[0].n ? (f.n / funil[0].n) * 100 : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </Cartao>
        <Cartao>
          <Subtitulo>Saúde da operação</Subtitulo>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-texto-suave">Taxa de disputa</span><span className="font-semibold">{pct(saude.taxaDisputa)} <span className="font-normal text-texto-suave">({saude.disputasTotal} de {saude.ordens})</span></span></div>
            <div className="flex justify-between"><span className="text-texto-suave">Prestadores com 3+ avaliações</span><span className="font-semibold">{pct(saude.prestadoresComAvaliacoes)}</span></div>
            <div className="flex justify-between"><span className="text-texto-suave">Prestadores em alerta</span><span className="font-semibold">{saude.prestadoresComAlerta} de {saude.prestadoresTotal}</span></div>
            <div className="flex justify-between"><span className="text-texto-suave">Conversão em aprovação</span><span className="font-semibold">{funil[1].n ? pct(funil[2].n / funil[1].n) : "-"}</span></div>
          </div>
        </Cartao>
      </div>

      <div className="mt-6">
        <Subtitulo>Todas as ordens de serviço</Subtitulo>
        <form className="mb-3 flex flex-wrap gap-2">
          <input name="q" defaultValue={typeof sp.q === "string" ? sp.q : ""} placeholder="Buscar cliente, prestador ou serviço" className={`${classeInput} max-w-xs`} />
          <select name="status" defaultValue={status} className={`${classeInput} max-w-48`}>
            <option value="">Todos os status</option>
            {Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button className="rounded-xl bg-primaria px-4 py-2 text-sm font-semibold text-primaria-texto hover:bg-primaria-escura">Filtrar</button>
          {(status || q) && <Link href="/admin" className="self-center text-sm text-primaria hover:underline">Limpar</Link>}
        </form>
        <Cartao>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave">
              <tr><th className="py-1">OS</th><th className="py-1">Cliente</th><th className="py-1">Prestador</th><th className="py-1">Serviço</th><th className="py-1">Tipo</th><th className="py-1">Data</th><th className="py-1">Pagamento</th><th className="py-1">Status</th><th className="py-1 text-right">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {ordens.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-texto-suave">Nenhuma OS encontrada</td></tr>}
              {ordens.map((o) => {
                const total = calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { desconto: o.desconto }).total;
                return (
                  <tr key={o.id} className="hover:bg-superficie-2">
                    <td className="py-2"><Link href={`/admin/os/${o.id}`} className="font-semibold text-primaria hover:underline">#{o.id}</Link></td>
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
