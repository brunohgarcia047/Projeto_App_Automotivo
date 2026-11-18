import Link from "next/link";
import { funilOS, pendenciasCentral, saudeOperacao } from "@/lib/admin-analise";
import { listarTodasOS, resumoAdmin } from "@/lib/repo";
import { calcularOrcamento, moeda } from "@/lib/orcamento";
import { Cartao, Estatistica, Etiqueta, Titulo, Vazio } from "@/components/ui";

const TIPOS: Record<string, string> = { todas: "Todas", disputa: "Disputas", pagamento: "Pagamentos", aprovacao: "Aprovações", orcamento: "Orçamentos", pedido: "Pedidos", prestador: "Prestadores" };
const COR_PRIO = { 1: "bg-red-600", 2: "bg-amber-500", 3: "bg-blue-500" } as const;

export default async function CentralPage(props: PageProps<"/admin/central">) {
  const sp = await props.searchParams;
  const filtro = typeof sp.tipo === "string" && sp.tipo in TIPOS ? sp.tipo : "todas";
  const todas = pendenciasCentral();
  const lista = filtro === "todas" ? todas : todas.filter((p) => p.tipo === filtro);
  const r = resumoAdmin();
  const ordens = listarTodasOS();
  const retido = ordens.filter((o) => o.pagamento === "retido").reduce((s, o) => s + calcularOrcamento(o.itens, o.prestador.valor_hora, o.origem, { incluirRetificacao: false, desconto: o.desconto }).total, 0);
  const funil = funilOS();
  const saude = saudeOperacao();
  const urgentes = todas.filter((p) => p.prio === 1).length;

  return (
    <>
      <Titulo sub={todas.length ? `${urgentes ? `${urgentes} urgente(s) · ` : ""}${todas.length} item(ns) aguardando ação` : "Nada pendente"}>Central</Titulo>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Estatistica rotulo="Concluídas sem disputa" valor={funil[4].n} destaque />
        <Estatistica rotulo="Valor retido" valor={moeda(retido)} />
        <Estatistica rotulo="Disputas abertas" valor={r.disputasAbertas} />
        <Estatistica rotulo="Taxa de disputa" valor={`${(saude.taxaDisputa * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(TIPOS).map(([k, l]) => {
          const n = k === "todas" ? todas.length : todas.filter((p) => p.tipo === k).length;
          return (
            <Link key={k} href={k === "todas" ? "/admin/central" : `/admin/central?tipo=${k}`} className={`rounded-full border px-3 py-1 text-sm ${filtro === k ? "border-texto bg-texto text-fundo" : "border-borda bg-superficie text-texto hover:bg-superficie-2"}`}>
              {l} {n > 0 && <span className="opacity-70">({n})</span>}
            </Link>
          );
        })}
      </div>
      {lista.length === 0 ? (
        <Vazio>Nenhuma pendência</Vazio>
      ) : (
        <Cartao className="p-0">
          <ul className="divide-y divide-borda">
            {lista.map((p, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <span className={`h-10 w-1 shrink-0 rounded ${COR_PRIO[p.prio]}`} aria-label={`Prioridade ${p.prio}`} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{p.titulo}</div>
                  <div className="text-sm text-texto-suave">{p.detalhe}</div>
                </div>
                {p.prio === 1 && <Etiqueta cor="red">Urgente</Etiqueta>}
                <Link href={p.href} className="rounded-xl bg-primaria px-3 py-1.5 text-sm font-semibold text-primaria-texto hover:bg-primaria-escura">{p.rotulo}</Link>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </>
  );
}
