import Link from "next/link";
import { anunciosComMensagensDoCliente, listarAnuncios } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { CLASSIFICACAO_LABEL, type ClassificacaoAnuncio } from "@/lib/tipos";
import { BotaoLink, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function AnunciosPage(props: PageProps<"/cliente/anuncios">) {
  const s = await exigirSessao("cliente");
  const sp = await props.searchParams;
  const texto = typeof sp.q === "string" ? sp.q : "";
  const classificacao = (typeof sp.classificacao === "string" && sp.classificacao in CLASSIFICACAO_LABEL ? sp.classificacao : undefined) as ClassificacaoAnuncio | undefined;
  const anoMin = typeof sp.ano === "string" ? Number(sp.ano) : undefined;
  const kmMax = typeof sp.km === "string" ? Number(sp.km) : undefined;
  const anuncios = listarAnuncios({ texto, classificacao, anoMin, kmMax });
  const conversas = anunciosComMensagensDoCliente(s.id);
  const corClass: Record<ClassificacaoAnuncio, string> = { certificado: "green", bom_estado: "blue", repasse: "amber" };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo sub="Busque por modelo, filtre por ano e km e escolha a classificação. Negociação por chat interno com aviso anti-golpe.">
          Comprar carro
        </Titulo>
        <BotaoLink href="/cliente/vender" variante="secundario">Anunciar o meu</BotaoLink>
      </div>

      <form className="mb-4 grid gap-2 sm:grid-cols-5">
        <input name="q" defaultValue={texto} className={`${classeInput} sm:col-span-2`} placeholder="Modelo (ex.: Civic)" />
        <input name="ano" type="number" defaultValue={anoMin || ""} className={classeInput} placeholder="Ano mínimo" />
        <input name="km" type="number" defaultValue={kmMax || ""} className={classeInput} placeholder="Km máximo" />
        <button className="rounded-lg bg-primaria px-4 py-2 text-sm font-bold text-primaria-texto">Filtrar</button>
      </form>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link href="/cliente/anuncios" className={`rounded-full px-3 py-1 ${!classificacao ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}>Todos</Link>
        {(Object.keys(CLASSIFICACAO_LABEL) as ClassificacaoAnuncio[]).map((c) => (
          <Link key={c} href={`/cliente/anuncios?classificacao=${c}`} title={CLASSIFICACAO_LABEL[c].explicacao} className={`rounded-full px-3 py-1 ${classificacao === c ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}>
            {CLASSIFICACAO_LABEL[c].nome}
          </Link>
        ))}
      </div>

      {conversas.length > 0 && (
        <div className="mb-6 rounded-lg border border-borda bg-superficie p-3 text-sm">
          <span className="font-medium">Suas negociações:</span>{" "}
          {conversas.map((a) => (
            <Link key={a.id} href={`/cliente/anuncios/${a.id}`} className="mr-3 text-primaria hover:underline">{a.veiculo.marca} {a.veiculo.modelo}</Link>
          ))}
        </div>
      )}

      {anuncios.length === 0 ? (
        <Vazio>Nenhum anúncio com esses filtros.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {anuncios.map((a) => (
            <Cartao key={a.id} className={a.classificacao === "certificado" ? "border-emerald-500/40" : ""}>
              <div className="mb-2 flex h-28 items-center justify-center rounded-lg bg-superficie-2 text-5xl">🚘</div>
              <div className="flex items-start justify-between gap-2">
                <Link href={`/cliente/anuncios/${a.id}`} className="text-lg font-semibold text-primaria hover:underline">{a.veiculo.marca} {a.veiculo.modelo}</Link>
                <Etiqueta cor={corClass[a.classificacao]}>{CLASSIFICACAO_LABEL[a.classificacao].nome}</Etiqueta>
              </div>
              <div className="text-xs text-texto-suave">{a.veiculo.ano} · {a.veiculo.km_atual.toLocaleString("pt-BR")} km · {a.ehGaragem ? "Garagem" : "Particular"} · {a.servicosNoApp} serviço(s) no app</div>
              <div className="mt-2 text-2xl font-bold text-texto">{moeda(a.preco)}</div>
              {a.classificacao === "repasse" && <div className="text-xs text-amber-400">Reparos estimados: {moeda(a.custoReparos)}</div>}
              {a.vendedor_id === s.id && <div className="mt-1 text-xs text-primaria">Seu anúncio</div>}
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
