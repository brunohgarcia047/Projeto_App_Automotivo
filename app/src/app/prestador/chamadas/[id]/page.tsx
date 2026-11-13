import { notFound } from "next/navigation";
import { enviarProposta } from "@/actions/prestador";
import { obterChamada } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function ChamadaPrestadorPage(props: PageProps<"/prestador/chamadas/[id]">) {
  const s = await exigirSessao("prestador");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const chamada = obterChamada(Number(id));
  if (!chamada) notFound();
  const minha = chamada.propostas.find((p) => p.prestador_id === s.id);

  return (
    <>
      <Titulo sub={`${chamada.veiculo.marca} ${chamada.veiculo.modelo} ${chamada.veiculo.ano} · ${chamada.cliente.cidade} · ${dataHoraBr(chamada.criado_em)}`}>
        Chamada #{chamada.id}
      </Titulo>
      {sp.enviada && <Aviso tipo="sucesso">Proposta enviada. O cliente compara e escolhe.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {chamada.status !== "aberta" && <Aviso tipo="info">Esta chamada já foi fechada.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Dano descrito pelo cliente</Subtitulo>
            <p className="text-sm text-texto">{chamada.descricao}</p>
            <div className="mt-2 flex gap-2">
              {chamada.fotos_externas === 1 && <Etiqueta cor="green">fotos externas</Etiqueta>}
              {chamada.fotos_internas === 1 && <Etiqueta cor="green">fotos internas</Etiqueta>}
              {chamada.video === 1 && <Etiqueta cor="green">vídeo</Etiqueta>}
            </div>
          </Cartao>
          <Cartao>
            <Subtitulo>Concorrência</Subtitulo>
            <p className="text-sm text-texto-suave">
              {chamada.propostas.length} proposta(s) enviada(s). Você não vê os valores dos concorrentes, só a quantidade.
            </p>
          </Cartao>
        </div>
        <Cartao>
          <Subtitulo>{minha ? "Sua proposta (pode refazer)" : "Enviar proposta"}</Subtitulo>
          {minha && (
            <p className="mb-2 text-xs text-texto-suave">
              Atual: {moeda(minha.valor_min)} a {moeda(minha.valor_max)} · {minha.prazo_dias} dia(s)
            </p>
          )}
          {chamada.status === "aberta" && (
            <form action={enviarProposta} className="space-y-2">
              <input type="hidden" name="chamada_id" value={chamada.id} />
              <div className="grid grid-cols-2 gap-2">
                <Campo rotulo="A partir de (R$)">
                  <input name="valor_min" type="number" min={1} step="10" required className={classeInput} defaultValue={minha?.valor_min} />
                </Campo>
                <Campo rotulo="Teto (R$)">
                  <input name="valor_max" type="number" min={1} step="10" required className={classeInput} defaultValue={minha?.valor_max} />
                </Campo>
              </div>
              <Campo rotulo="Prazo (dias)" ajuda="Atraso sobre o prazo que você informa pesa no ranking.">
                <input name="prazo_dias" type="number" min={1} defaultValue={minha?.prazo_dias ?? 3} className={classeInput} />
              </Campo>
              <Campo rotulo="Observação">
                <textarea name="observacao" rows={3} className={classeInput} defaultValue={minha?.observacao} placeholder="Ex.: inclui pintura do para-choque e alinhamento do capô" />
              </Campo>
              <Botao className="w-full">Enviar proposta</Botao>
              <p className="text-xs text-texto-suave">
                O teto é o máximo cobrado. Acima disso, só com retificação justificada (foto ou nota fiscal da peça).
              </p>
            </form>
          )}
        </Cartao>
      </div>
    </>
  );
}
