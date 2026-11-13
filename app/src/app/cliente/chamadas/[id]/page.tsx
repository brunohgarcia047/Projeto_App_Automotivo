import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { escolherProposta } from "@/actions/cliente";
import { obterChamada } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Estrelas, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function ChamadaPage(props: PageProps<"/cliente/chamadas/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const chamada = obterChamada(Number(id));
  if (!chamada) notFound();
  if (chamada.cliente_id !== s.id) redirect("/cliente");
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`${chamada.veiculo.marca} ${chamada.veiculo.modelo} · aberta em ${dataHoraBr(chamada.criado_em)}`}>
        Chamada #{chamada.id} · {chamada.status === "aberta" ? "aguardando propostas" : "fechada"}
      </Titulo>
      {sp.criada && <Aviso tipo="sucesso">Chamada enviada às latoarias próximas. As propostas aparecem aqui.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {chamada.status === "fechada" && chamada.os_id && (
        <Aviso tipo="sucesso">
          Proposta aceita. Acompanhe na <Link href={`/cliente/os/${chamada.os_id}`} className="underline">OS #{chamada.os_id}</Link>.
        </Aviso>
      )}

      <Cartao className="mb-6">
        <Subtitulo>Dano descrito</Subtitulo>
        <p className="text-sm text-texto">{chamada.descricao}</p>
        <div className="mt-2 flex gap-2">
          {chamada.fotos_externas === 1 && <Etiqueta cor="green">fotos externas</Etiqueta>}
          {chamada.fotos_internas === 1 && <Etiqueta cor="green">fotos internas</Etiqueta>}
          {chamada.video === 1 && <Etiqueta cor="green">vídeo</Etiqueta>}
        </div>
      </Cartao>

      <Subtitulo>Propostas ({chamada.propostas.length})</Subtitulo>
      {chamada.propostas.length === 0 ? (
        <Vazio>Nenhuma proposta ainda. As latoarias respondem com faixa de valor e teto.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {chamada.propostas.map((p) => (
            <Cartao key={p.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-semibold">{p.prestador.nome}</div>
                  <div className="text-xs text-texto-suave">{p.prestador.cidade} · {p.distancia} km</div>
                </div>
                <Estrelas nota={p.stats.mediaAvaliacao} />
              </div>
              <div className="mt-3 text-sm">
                <div>
                  Faixa: <span className="font-medium">{moeda(p.valor_min)}</span> a{" "}
                  <span className="font-semibold text-emerald-400">{moeda(p.valor_max)} (teto)</span>
                </div>
                <div className="text-xs text-texto-suave">Prazo: {p.prazo_dias} dia(s) · {p.stats.concluidos} serviços concluídos{p.stats.atrasados ? ` · ${p.stats.atrasados} atrasado(s)` : ""}</div>
                {p.observacao && <p className="mt-1 text-texto">{p.observacao}</p>}
              </div>
              {chamada.status === "aberta" && (
                <form action={escolherProposta} className="mt-3 flex items-end gap-2">
                  <input type="hidden" name="chamada_id" value={chamada.id} />
                  <input type="hidden" name="proposta_id" value={p.id} />
                  <Campo rotulo="Levar o carro em">
                    <input name="data_agendada" type="date" min={dataMin} required className={classeInput} />
                  </Campo>
                  <Botao variante="sucesso">Escolher</Botao>
                </form>
              )}
            </Cartao>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-texto-suave">
        O teto é o máximo cobrado. Aumento só com justificativa e prova (foto ou nota fiscal da peça), aprovado por você.
      </p>
    </>
  );
}
