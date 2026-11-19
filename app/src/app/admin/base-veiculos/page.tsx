import { conferirCompilacaoAction, decidirDefeitoAction, decidirSugestaoAction } from "@/actions/admin";
import { compilacaoAConferir, defeitosEmAnalise, ROTULO_CAMPO, sugestoesIguais, sugestoesPendentes } from "@/lib/referencia";
import { Aviso, Botao, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

type Sugestao = { id: number; modelo_id: string; campo: string; valor_atual: string; valor_sugerido: string; motivo: string; prova: string; os_id: number | null; marca: string; modelo: string; motor: string; geracao: string };

// Base de veículos: o que os mecânicos sugerem a partir das OS e o que veio de compilações a conferir.
export default async function BaseVeiculosPage(props: PageProps<"/admin/base-veiculos">) {
  const sp = await props.searchParams;
  const sugestoes = sugestoesPendentes() as unknown as Sugestao[];
  const novos = defeitosEmAnalise();
  const conferir = compilacaoAConferir();
  return (
    <>
      <Titulo sub="Nada muda na base sem a sua aprovação">Base de veículos</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <Subtitulo>Sugestões de correção vindas de OS ({sugestoes.length})</Subtitulo>
      {sugestoes.length === 0 ? <Vazio>Nenhuma sugestão pendente.</Vazio> : (
        <div className="mb-8 space-y-3">
          {sugestoes.map((s) => (
            <Cartao key={s.id}>
              <div className="font-semibold">{s.marca} {s.modelo} · {s.geracao} · motor {s.motor}</div>
              <div className="text-sm">{ROTULO_CAMPO[s.campo] ?? s.campo}: <span className="text-texto-suave line-through">{s.valor_atual || "(vazio)"}</span> → <b>{s.valor_sugerido}</b></div>
              <div className="text-xs text-texto-suave">Motivo: {s.motivo || "-"} · Prova: {s.prova} {s.os_id ? `· OS #${s.os_id}` : ""}</div>
              <div className="mt-1"><Etiqueta cor={sugestoesIguais(s.modelo_id, s.campo, s.valor_sugerido) > 1 ? "green" : "zinc"}>{sugestoesIguais(s.modelo_id, s.campo, s.valor_sugerido)} autor(es) diferente(s) sugeriram o mesmo valor</Etiqueta></div>
              <form action={decidirSugestaoAction} className="mt-2 flex gap-2">
                <input type="hidden" name="sugestao_id" value={s.id} />
                <Botao name="decisao" value="aprovar" variante="sucesso">Aprovar</Botao>
                <Botao name="decisao" value="recusar" variante="secundario">Recusar</Botao>
              </form>
            </Cartao>
          ))}
        </div>
      )}

      <Subtitulo>Defeitos registrados em OS, em análise ({novos.length})</Subtitulo>
      {novos.length === 0 ? <Vazio>Nenhum defeito em análise.</Vazio> : (
        <div className="mb-8 space-y-3">
          {novos.map((d) => (
            <Cartao key={d.id}>
              <div className="font-semibold">{d.marca} {d.modelo}: {d.defeito}</div>
              <div className="text-sm">{d.sintoma && `Sintoma: ${d.sintoma}. `}{d.verificar && `Verificar: ${d.verificar}.`}</div>
              <div className="text-xs text-texto-suave">Gravidade {d.gravidade} · {d.origem_texto}</div>
              <form action={decidirDefeitoAction} className="mt-2 flex gap-2">
                <input type="hidden" name="defeito_id" value={d.id} />
                <Botao name="decisao" value="aprovar" variante="sucesso">Aprovar</Botao>
                <Botao name="decisao" value="recusar" variante="secundario">Recusar</Botao>
              </form>
            </Cartao>
          ))}
        </div>
      )}

      <Subtitulo>Itens da compilação de terceiros a conferir ({conferir.length})</Subtitulo>
      <p className="mb-2 text-xs text-texto-suave">Enquanto não conferidos com outra fonte, estes itens aparecem para o dono do carro, mas ficam fora do anúncio de venda.</p>
      {conferir.length === 0 ? <Vazio>Nada a conferir.</Vazio> : (
        <div className="space-y-2">
          {conferir.map((d) => (
            <Cartao key={d.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span><b>{d.marca} {d.modelo}</b>: {d.defeito} <span className="text-xs text-texto-suave">({d.gravidade})</span></span>
                <form action={conferirCompilacaoAction} className="flex items-center gap-2">
                  <input type="hidden" name="defeito_id" value={d.id} />
                  <select name="origem" className={classeInput} defaultValue=""><option value="" disabled>Confirmado por…</option><option value="donos">Relatos de donos</option><option value="mecanicos">Relato de mecânicos</option></select>
                  <Botao variante="secundario">Confirmar</Botao>
                </form>
              </div>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
