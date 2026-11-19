import Link from "next/link";
import { alternarFavoritoAction } from "@/actions/cliente";
import {
  buscarServicosPorTexto,
  listarPrestadoresRanqueados,
  listarServicos,
  listarVeiculosDoCliente,
  obterCliente,
  obterServico,
  type OrdenacaoLista,
} from "@/lib/repo";
import { dicaDoServico, vincularVeiculo } from "@/lib/referencia";
import { contratoAtivoDoCliente } from "@/lib/frota-locacao";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { CATEGORIAS, LINHAS_PECA, LINHA_PADRAO, type Categoria, type LinhaPeca } from "@/lib/tipos";
import { Cartao, Estrelas, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

const ORDENACOES: [OrdenacaoLista, string][] = [
  ["ranking", "Recomendados"],
  ["proximidade", "Mais próximos"],
  ["avaliacao", "Melhor avaliados"],
  ["preco", "Menor preço"],
];

// Busca com IA (seção 4): o cliente digita o que precisa, escolhe o veículo e vê oficinas com orçamento,
// sem compromisso. A OS só nasce quando ele toca em "agendar" numa oficina.
export default async function BuscarPage(props: PageProps<"/cliente/buscar">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const categoria = (typeof sp.categoria === "string" && sp.categoria in CATEGORIAS ? sp.categoria : undefined) as Categoria | undefined;
  const ordenacao = (typeof sp.ordem === "string" ? sp.ordem : "ranking") as OrdenacaoLista;
  const linha = (typeof sp.linha === "string" && sp.linha in LINHAS_PECA ? sp.linha : LINHA_PADRAO) as LinhaPeca;
  const servicoId = typeof sp.servico === "string" ? Number(sp.servico) : undefined;
  const veiculos = listarVeiculosDoCliente(s.id);
  const veiculoId = typeof sp.veiculo === "string" ? Number(sp.veiculo) : veiculos[0]?.id;

  const sugestoes = q ? buscarServicosPorTexto(q) : [];
  const servico = servicoId ? obterServico(servicoId) : sugestoes.length === 1 ? sugestoes[0] : undefined;
  const categoriaEfetiva = servico?.categoria ?? categoria;
  const servicosDaCategoria = categoriaEfetiva ? listarServicos(categoriaEfetiva).filter((x) => x.nivel !== null) : [];
  const contratoAtivo = contratoAtivoDoCliente(s.id);
  const veiculoEscolhido = veiculos.find((v) => v.id === veiculoId);
  const refVeic = veiculoEscolhido ? vincularVeiculo(veiculoEscolhido) : null;
  const dica = servico && refVeic ? dicaDoServico(refVeic.id, servico.nome) : null;
  const lista = categoriaEfetiva || servico ? listarPrestadoresRanqueados(cliente, categoriaEfetiva, ordenacao, { servicoId: servico?.id, linha, frotistasIds: contratoAtivo ? [contratoAtivo.frotista_id] : [] }) : [];

  const linkCom = (mudancas: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const atual: Record<string, string | undefined> = {
      q: q || undefined,
      categoria: categoriaEfetiva,
      ordem: ordenacao !== "ranking" ? ordenacao : undefined,
      linha: linha !== LINHA_PADRAO ? linha : undefined,
      servico: servico ? String(servico.id) : undefined,
      veiculo: veiculoId ? String(veiculoId) : undefined,
      ...mudancas,
    };
    for (const [k, v] of Object.entries(atual)) if (v) p.set(k, v);
    const qs = p.toString();
    return `/cliente/buscar${qs ? `?${qs}` : ""}`;
  };

  const linkPrestador = (id: number) => {
    const p = new URLSearchParams();
    if (servico) p.set("servico", String(servico.id));
    if (veiculoId) p.set("veiculo", String(veiculoId));
    p.set("linha", linha);
    return `/cliente/prestadores/${id}?${p.toString()}`;
  };

  return (
    <>
      <Titulo>
        Buscar serviços
      </Titulo>

      <form action="/cliente/buscar" className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={q} className={`${classeInput} sm:flex-1`} placeholder="O que seu carro precisa?" />
        <select name="veiculo" className={`${classeInput} sm:w-56`} defaultValue={veiculoId}>
          {veiculos.map((v) => (
            <option key={v.id} value={v.id}>{v.marca} {v.modelo}</option>
          ))}
        </select>
        <button className="rounded-lg bg-primaria px-5 py-2 text-sm font-bold text-primaria-texto hover:bg-primaria-escura">🔍 Buscar</button>
      </form>

      {q && !servico && /insulfil|pelicula|fume|vidro escuro/i.test(q.normalize("NFD").replace(/[̀-ͯ]/g, "")) && (
        <div className="mb-6 rounded-xl border border-primaria/40 bg-primaria/10 p-4">
          <div className="mb-2 text-sm font-semibold">Entendi que você pode precisar de:</div>
          <Link href={linkCom({ categoria: "som_insulfilm", servico: undefined })} className="rounded-lg border border-borda bg-superficie px-3 py-1.5 text-sm hover:border-primaria">
            Insulfilm (película nos vidros) <span className="text-xs text-texto-suave">· {CATEGORIAS.som_insulfilm}</span>
          </Link>
        </div>
      )}
      {q && sugestoes.length === 0 && !/insulfil|pelicula|fume|vidro escuro/i.test(q.normalize("NFD").replace(/[̀-ͯ]/g, "")) && (
        <Vazio>Nada encontrado para “{q}”</Vazio>
      )}
      {q && sugestoes.length > 1 && !servico && (
        <div className="mb-6 rounded-xl border border-primaria/40 bg-primaria/10 p-4">
          <div className="mb-2 text-sm font-semibold">Entendi que você pode precisar de:</div>
          <div className="flex flex-wrap gap-2">
            {sugestoes.map((sv) => (
              <Link key={sv.id} href={linkCom({ servico: String(sv.id), categoria: sv.categoria })} className="rounded-lg border border-borda bg-superficie px-3 py-1.5 text-sm hover:border-primaria">
                {sv.nome} <span className="text-xs text-texto-suave">· {CATEGORIAS[sv.categoria]}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {dica && <p className="mb-4 rounded-lg border border-borda bg-superficie-2 px-3 py-2 text-sm">{dica.texto} <span className="text-xs text-texto-suave">({dica.confianca})</span></p>}

      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(CATEGORIAS) as Categoria[])
          .filter((c) => !["autopeca", "outros", "posto", "vistoria", "despachante"].includes(c))
          .map((c) => (
            <Link
              key={c}
              href={linkCom({ categoria: c, servico: undefined, q: undefined })}
              className={`rounded-full px-3 py-1 text-sm ${categoriaEfetiva === c ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}
            >
              {CATEGORIAS[c]}
            </Link>
          ))}
        <Link href="/cliente/postos" className="rounded-full border border-borda bg-superficie px-3 py-1 text-sm">Postos</Link>
        <Link href="/cliente/prestadores?categoria=despachante" className="rounded-full border border-borda bg-superficie px-3 py-1 text-sm">Despachante</Link>
        <Link href="/cliente/prestadores?categoria=vistoria" className="rounded-full border border-borda bg-superficie px-3 py-1 text-sm">Vistoria</Link>
        <Link href="/cliente/outros" className="rounded-full border border-dashed border-borda bg-superficie px-3 py-1 text-sm">Outros</Link>
      </div>

      {categoriaEfetiva && servicosDaCategoria.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-texto-suave">Serviço:</span>
          <Link href={linkCom({ servico: undefined })} className={`rounded-lg px-3 py-1 ${!servico ? "bg-texto text-fundo" : "border border-borda bg-superficie"}`}>Qualquer</Link>
          {servicosDaCategoria.map((sv) => (
            <Link key={sv.id} href={linkCom({ servico: String(sv.id) })} className={`rounded-lg px-3 py-1 ${servico?.id === sv.id ? "bg-texto text-fundo" : "border border-borda bg-superficie"}`}>
              {sv.nome}
            </Link>
          ))}
        </div>
      )}

      {servico && servico.preco_fixo === 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-texto-suave">Linha da peça:</span>
          {(["original", "primeira", "economica"] as LinhaPeca[]).map((l) => (
            <Link key={l} href={linkCom({ linha: l })} title={LINHAS_PECA[l].explicacao} className={`rounded-lg px-3 py-1 ${linha === l ? "bg-destaque text-white" : "border border-borda bg-superficie"}`}>
              {LINHAS_PECA[l].nome}
            </Link>
          ))}
          <span className="w-full text-xs text-texto-suave">{LINHAS_PECA[linha].explicacao} Todas as oficinas são calculadas na mesma linha.</span>
        </div>
      )}

      {(categoriaEfetiva || servico) && (
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-texto-suave">Ordenar por:</span>
          {ORDENACOES.map(([valor, rotulo]) => (
            <Link key={valor} href={linkCom({ ordem: valor })} className={`rounded-lg px-3 py-1 ${ordenacao === valor ? "bg-texto text-fundo" : "border border-borda bg-superficie"}`}>
              {rotulo}
            </Link>
          ))}
        </div>
      )}

      {categoriaEfetiva === "lataria" && (
        <div className="mb-6 rounded-lg border border-primaria/40 bg-primaria/10 p-3 text-sm">
          <Link href="/cliente/chamadas/nova" className="text-primaria underline">Médio reparo (leilão)</Link>
        </div>
      )}

      {!categoriaEfetiva && !servico && !q && <Vazio>Escolha uma categoria</Vazio>}

      {lista.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {lista.map((p) => (
            <Cartao key={p.id} className={p.topoPatrocinado ? "border-primaria/60" : ""}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={linkPrestador(p.id)} className="text-lg font-semibold text-primaria hover:underline">{p.nome}</Link>
                  <div className="text-sm text-texto-suave">{CATEGORIAS[p.categoria]} · {p.cidade}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.propria && <Etiqueta cor="primaria">Oficina própria</Etiqueta>}
                  {p.topoPatrocinado && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
                  {p.stats.selos.map((sl) => <Etiqueta key={sl} cor="green">{sl}</Etiqueta>)}
                  {p.relacionado && <Etiqueta cor="purple">Também faz</Etiqueta>}
                  {p.agenda_aberta === 0 && <Etiqueta cor="red">Agenda fechada</Etiqueta>}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-texto">
                <Estrelas nota={p.stats.mediaAvaliacao} />
                <span>{p.distancia} km</span>
                {p.valor_hora > 0 && <span>{moeda(p.valor_hora)}/h</span>}
                <span className="text-xs text-texto-suave">responde em ~{p.tempo_resposta_min} min</span>
              </div>
              {p.estimativa !== null && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-destaque/15 px-3 py-2 text-sm">
                  <span>
                    <span className="text-xl font-bold text-texto">{moeda(p.estimativa)}</span>{" "}
                    <span className="text-xs text-texto-suave">estimativa de {servico?.nome}{servico?.preco_fixo === 0 ? ` (${LINHAS_PECA[linha].nome.toLowerCase()})` : ""}</span>
                  </span>
                  <Link href={linkPrestador(p.id)} className="rounded-lg bg-primaria px-3 py-1.5 text-xs font-bold text-primaria-texto">Agendar</Link>
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {p.especialidadesLista.slice(0, 4).map((e) => <Etiqueta key={e}>{e}</Etiqueta>)}
                <form action={alternarFavoritoAction} className="ml-auto">
                  <input type="hidden" name="prestador_id" value={p.id} />
                  <input type="hidden" name="voltar" value={linkCom({})} />
                  <button className={`text-lg ${p.favorito ? "text-primaria" : "text-texto-suave"}`} title="Favoritar">{p.favorito ? "★" : "☆"}</button>
                </form>
              </div>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
