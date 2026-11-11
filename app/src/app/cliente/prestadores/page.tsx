import Link from "next/link";
import { listarPrestadoresRanqueados, listarServicos, obterCliente, obterServico, type OrdenacaoLista } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS, LINHAS_PECA, LINHA_PADRAO, type Categoria, type LinhaPeca } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo, Vazio } from "@/components/ui";

const ORDENACOES: [OrdenacaoLista, string][] = [
  ["ranking", "Recomendados"],
  ["proximidade", "Mais próximos"],
  ["avaliacao", "Melhor avaliados"],
  ["preco", "Menor preço"],
];

export default async function PrestadoresPage(props: PageProps<"/cliente/prestadores">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const categoria = (typeof sp.categoria === "string" && sp.categoria in CATEGORIAS ? sp.categoria : undefined) as
    | Categoria
    | undefined;
  const ordenacao = (typeof sp.ordem === "string" ? sp.ordem : "ranking") as OrdenacaoLista;
  const linha = (typeof sp.linha === "string" && sp.linha in LINHAS_PECA ? sp.linha : LINHA_PADRAO) as LinhaPeca;
  const servicoId = typeof sp.servico === "string" ? Number(sp.servico) : undefined;
  const servico = servicoId ? obterServico(servicoId) : undefined;
  const veiculo = typeof sp.veiculo === "string" ? sp.veiculo : undefined;

  const lista = listarPrestadoresRanqueados(cliente, categoria, ordenacao, { servicoId, linha });
  const servicosDaCategoria = categoria ? listarServicos(categoria).filter((x) => x.nivel !== null) : [];

  const linkCom = (mudancas: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const atual: Record<string, string | undefined> = {
      categoria,
      ordem: ordenacao !== "ranking" ? ordenacao : undefined,
      linha: linha !== LINHA_PADRAO ? linha : undefined,
      servico: servicoId ? String(servicoId) : undefined,
      veiculo,
      ...mudancas,
    };
    for (const [k, v] of Object.entries(atual)) if (v) p.set(k, v);
    const q = p.toString();
    return `/cliente/prestadores${q ? `?${q}` : ""}`;
  };

  const linkPrestador = (id: number) => {
    const p = new URLSearchParams();
    if (servicoId) p.set("servico", String(servicoId));
    if (veiculo) p.set("veiculo", veiculo);
    p.set("linha", linha);
    return `/cliente/prestadores/${id}?${p.toString()}`;
  };

  return (
    <>
      <Titulo sub="Escolha a categoria, o serviço e a linha da peça. Todas as oficinas são calculadas na mesma linha, para a comparação ser justa.">
        Buscar serviços
      </Titulo>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={linkCom({ categoria: undefined, servico: undefined })} className={`rounded-full px-3 py-1 text-sm ${!categoria ? "bg-blue-600 text-white" : "bg-white border border-zinc-300"}`}>
          Todos
        </Link>
        {(Object.keys(CATEGORIAS) as Categoria[])
          .filter((c) => c !== "autopeca" && c !== "outros")
          .map((c) => (
            <Link
              key={c}
              href={linkCom({ categoria: c, servico: undefined })}
              className={`rounded-full px-3 py-1 text-sm ${categoria === c ? "bg-blue-600 text-white" : "bg-white border border-zinc-300"}`}
            >
              {CATEGORIAS[c]}
            </Link>
          ))}
        <Link href="/cliente/outros" className="rounded-full border border-dashed border-zinc-400 bg-white px-3 py-1 text-sm">
          Outros
        </Link>
      </div>

      {categoria && servicosDaCategoria.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-zinc-500">Serviço:</span>
          <Link href={linkCom({ servico: undefined })} className={`rounded-lg px-3 py-1 ${!servicoId ? "bg-zinc-800 text-white" : "bg-white border border-zinc-300"}`}>
            Qualquer
          </Link>
          {servicosDaCategoria.map((sv) => (
            <Link
              key={sv.id}
              href={linkCom({ servico: String(sv.id) })}
              className={`rounded-lg px-3 py-1 ${servicoId === sv.id ? "bg-zinc-800 text-white" : "bg-white border border-zinc-300"}`}
            >
              {sv.nome}
            </Link>
          ))}
        </div>
      )}

      {servico && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-zinc-500">Linha da peça:</span>
          {(Object.keys(LINHAS_PECA) as LinhaPeca[]).map((l) => (
            <Link
              key={l}
              href={linkCom({ linha: l })}
              title={LINHAS_PECA[l].explicacao}
              className={`rounded-lg px-3 py-1 ${linha === l ? "bg-emerald-700 text-white" : "bg-white border border-zinc-300"}`}
            >
              {LINHAS_PECA[l].nome}
            </Link>
          ))}
          <span className="w-full text-xs text-zinc-500">{LINHAS_PECA[linha].explicacao}</span>
        </div>
      )}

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

      {categoria === "lataria" && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          <span className="font-medium">Lataria e pintura tem três níveis:</span> pequeno reparo com preço tabelado (escolha
          o serviço acima), médio reparo por{" "}
          <Link href="/cliente/chamadas/nova" className="underline">leilão reverso</Link> e grande reparo com avaliação
          presencial gratuita (abra o perfil da oficina e escolha “Avaliação presencial”).
        </div>
      )}

      {lista.length === 0 ? (
        <Vazio>Nenhum prestador nessa categoria.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lista.map((p) => (
            <Cartao key={p.id} className={p.patrocinado ? "border-amber-300" : ""}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={linkPrestador(p.id)} className="text-lg font-semibold text-blue-700 hover:underline">
                    {p.nome}
                  </Link>
                  <div className="text-sm text-zinc-500">{CATEGORIAS[p.categoria]} · {p.cidade}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
                  {p.novo === 1 && <Etiqueta cor="green">Novo no app</Etiqueta>}
                  {p.relacionado && <Etiqueta cor="purple">Também faz</Etiqueta>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-700">
                <Estrelas nota={p.stats.mediaAvaliacao} />
                <span>{p.distancia} km</span>
                {p.valor_hora > 0 && <span>{moeda(p.valor_hora)}/h</span>}
                <span className="text-xs text-zinc-500">responde em ~{p.tempo_resposta_min} min</span>
              </div>
              {p.estimativa !== null && (
                <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  <span className="font-semibold">{moeda(p.estimativa)}</span>{" "}
                  <span className="text-xs">estimativa de {servico?.nome} com peças {LINHAS_PECA[linha].nome.toLowerCase()}</span>
                </div>
              )}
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
