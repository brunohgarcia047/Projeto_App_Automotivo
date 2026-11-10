import Link from "next/link";
import { listarPrestadoresRanqueados, obterCliente, type OrdenacaoLista } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS, type Categoria } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo, Vazio } from "@/components/ui";

const ORDENACOES: [OrdenacaoLista, string][] = [
  ["ranking", "Recomendados"],
  ["proximidade", "Mais próximos"],
  ["avaliacao", "Melhor avaliados"],
  ["preco", "Menor valor/hora"],
];

export default async function PrestadoresPage(props: PageProps<"/cliente/prestadores">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const categoria = (typeof sp.categoria === "string" && sp.categoria in CATEGORIAS ? sp.categoria : undefined) as
    | Categoria
    | undefined;
  const ordenacao = (typeof sp.ordem === "string" ? sp.ordem : "ranking") as OrdenacaoLista;
  const extra = new URLSearchParams();
  if (typeof sp.servico === "string") extra.set("servico", sp.servico);
  if (typeof sp.veiculo === "string") extra.set("veiculo", sp.veiculo);

  const lista = listarPrestadoresRanqueados(cliente, categoria, ordenacao);

  const linkCom = (mudancas: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const cat = "categoria" in mudancas ? mudancas.categoria : categoria;
    const ord = "ordem" in mudancas ? mudancas.ordem : ordenacao;
    if (cat) p.set("categoria", cat);
    if (ord && ord !== "ranking") p.set("ordem", ord);
    extra.forEach((v, k) => p.set(k, v));
    const q = p.toString();
    return `/cliente/prestadores${q ? `?${q}` : ""}`;
  };

  return (
    <>
      <Titulo sub="Lista ordenável por proximidade, avaliação e preço. Patrocinados aparecem no topo com etiqueta.">
        Buscar serviços
      </Titulo>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={linkCom({ categoria: undefined })} className={`rounded-full px-3 py-1 text-sm ${!categoria ? "bg-blue-600 text-white" : "bg-white border border-zinc-300"}`}>
          Todos
        </Link>
        {(Object.keys(CATEGORIAS) as Categoria[]).map((c) => (
          <Link
            key={c}
            href={linkCom({ categoria: c })}
            className={`rounded-full px-3 py-1 text-sm ${categoria === c ? "bg-blue-600 text-white" : "bg-white border border-zinc-300"}`}
          >
            {CATEGORIAS[c]}
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-zinc-500">Ordenar por:</span>
        {ORDENACOES.map(([valor, rotulo]) => (
          <Link
            key={valor}
            href={linkCom({ ordem: valor })}
            className={`rounded-lg px-3 py-1 ${ordenacao === valor ? "bg-zinc-800 text-white" : "bg-white border border-zinc-300"}`}
          >
            {rotulo}
          </Link>
        ))}
      </div>

      {lista.length === 0 ? (
        <Vazio>Nenhum prestador nessa categoria.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lista.map((p) => (
            <Cartao key={p.id} className={p.patrocinado ? "border-amber-300" : ""}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/cliente/prestadores/${p.id}?${extra.toString()}`} className="text-lg font-semibold text-blue-700 hover:underline">
                    {p.nome}
                  </Link>
                  <div className="text-sm text-zinc-500">{CATEGORIAS[p.categoria]} · {p.cidade}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
                  {p.novo === 1 && <Etiqueta cor="green">Novo no app</Etiqueta>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-700">
                <Estrelas nota={p.stats.mediaAvaliacao} />
                <span>{p.distancia} km</span>
                {p.valor_hora > 0 && <span>{moeda(p.valor_hora)}/h</span>}
                <span className="text-xs text-zinc-500">responde em ~{p.tempo_resposta_min} min</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.especialidadesLista.slice(0, 5).map((e) => (
                  <Etiqueta key={e}>{e}</Etiqueta>
                ))}
              </div>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
