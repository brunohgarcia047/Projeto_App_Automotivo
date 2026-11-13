import { responderAvaliacaoAction } from "@/actions/prestador";
import { estatisticasPrestador, listarAvaliacoesDoPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Estatistica, Estrelas, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function AvaliacoesPrestadorPage(props: PageProps<"/prestador/avaliacoes">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const stats = estatisticasPrestador(s.id);
  const avaliacoes = listarAvaliacoesDoPrestador(s.id);
  const dicas: string[] = [];
  if (stats.medias.preco && stats.medias.preco < 4) dicas.push("Preço é o critério mais baixo: compare seu valor/hora com a média da categoria.");
  if (stats.medias.prazo && stats.medias.prazo < 4) dicas.push("Prazo pesa no ranking: informe prazos realistas na entrada do veículo.");
  if (stats.taxaAceitacao !== null && stats.taxaAceitacao < 0.8) dicas.push("Recuse só com motivo legítimo; aceitação baixa derruba a posição.");
  if (dicas.length === 0) dicas.push("Continue respondendo às avaliações publicamente; isso aumenta a confiança.");

  return (
    <>
      <Titulo sub="Só quem fez o serviço pelo app avalia. Você responde publicamente e pode contestar com provas; o administrador decide.">Avaliações e reputação</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Cartao className="py-4"><div className="text-xs text-texto-suave">Média geral</div><Estrelas nota={stats.mediaAvaliacao} /></Cartao>
        <Estatistica rotulo="Atendimento" valor={stats.medias.atendimento || "-"} />
        <Estatistica rotulo="Preço" valor={stats.medias.preco || "-"} />
        <Estatistica rotulo="Prazo" valor={stats.medias.prazo || "-"} />
        <Estatistica rotulo="Qualidade" valor={stats.medias.qualidade || "-"} />
        <Cartao className="py-4"><div className="text-xs text-texto-suave">Selos</div><div className="mt-1 flex flex-wrap gap-1">{stats.selos.length ? stats.selos.map((sl) => <Etiqueta key={sl} cor="green">{sl}</Etiqueta>) : <span className="text-xs text-texto-suave">nenhum ainda</span>}</div></Cartao>
      </div>
      <Aviso tipo="info"><span className="font-semibold">Dicas:</span> {dicas.join(" ")}</Aviso>

      {avaliacoes.length === 0 ? (
        <Vazio>Nenhuma avaliação ainda.</Vazio>
      ) : (
        <div className="space-y-3">
          {avaliacoes.map((a) => (
            <Cartao key={a.id}>
              <div className="flex items-start justify-between">
                <div>
                  <Estrelas nota={a.nota} />
                  <div className="text-xs text-texto-suave">{a.cliente_nome} · OS #{a.os_id} · {dataBr(a.data)} · atendimento {a.nota_atendimento} · preço {a.nota_preco} · prazo {a.nota_prazo} · qualidade {a.nota_qualidade}</div>
                </div>
                {a.contestada === 1 && <Etiqueta cor="amber">contestada</Etiqueta>}
              </div>
              {a.comentario && <p className="mt-1 text-sm text-texto">{a.comentario}</p>}
              {a.resposta_prestador ? (
                <p className="mt-2 rounded bg-superficie-2 p-2 text-sm">Sua resposta: {a.resposta_prestador}</p>
              ) : (
                <form action={responderAvaliacaoAction} className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="avaliacao_id" value={a.id} />
                  <div className="min-w-64 flex-1"><Campo rotulo="Responder publicamente"><input name="resposta" className={classeInput} /></Campo></div>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="contestar" className="h-4 w-4" /> Contestar com provas</label>
                  <Botao variante="secundario">Enviar</Botao>
                </form>
              )}
            </Cartao>
          ))}
        </div>
      )}
      <div className="mt-6">
        <Subtitulo>Avaliar clientes e parceiros</Subtitulo>
        <p className="text-sm text-texto-suave">Prestador avalia o cliente (visível só a prestadores) e avalia outros prestadores parceiros. Entra na próxima versão.</p>
      </div>
    </>
  );
}
