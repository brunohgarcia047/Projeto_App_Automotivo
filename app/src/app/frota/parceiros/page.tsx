import { convidarParceiroAction, removerParceiroAction, vincularParceiroAction } from "@/actions/frota";
import { listarParceiros, prestadoresParaVincular } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { CATEGORIAS } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function ParceirosFrotaPage(props: PageProps<"/frota/parceiros">) {
  const ctx = await exigirFrota({ modulo: "parceiros" });
  const sp = await props.searchParams;
  const parceiros = listarParceiros(ctx.frota.id);
  const disponiveis = prestadoresParaVincular(ctx.frota.id);
  return (
    <>
      <Titulo sub="Vincule prestadores que já estão no app ou convide quem ainda não está: oficinas, latoaria, ar-condicionado, lavação e proteção veicular.">Parceiros do frotista</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.convidado && <Aviso tipo="sucesso">Convite registrado. Na versão final ele sai por WhatsApp ou e-mail.</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {parceiros.length === 0 ? <Vazio>Nenhum parceiro.</Vazio> : parceiros.map((p) => (
            <Cartao key={p.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{p.prestador?.nome ?? p.nome_convite}</div>
                  <div className="text-xs text-texto-suave">{p.prestador ? `${CATEGORIAS[p.prestador.categoria]} · ${p.prestador.cidade} · ${p.prestador.telefone}` : `${p.categoria || "convidado"} · ${p.contato_convite}`}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Etiqueta cor={p.status === "vinculado" ? "green" : "amber"}>{p.status === "vinculado" ? "vinculado" : "convite enviado"}</Etiqueta>
                  {ctx.perm.gestao && (
                    <form action={removerParceiroAction}><input type="hidden" name="parceiro_id" value={p.id} /><button className="text-xs text-red-400 hover:underline">remover</button></form>
                  )}
                </div>
              </div>
            </Cartao>
          ))}
        </div>
        {ctx.perm.gestao && (
          <div className="space-y-6">
            <Cartao>
              <Subtitulo>Vincular prestador do app</Subtitulo>
              <form action={vincularParceiroAction} className="space-y-2">
                <Campo rotulo="Prestador">
                  <select name="prestador_id" className={classeInput}>{disponiveis.map((p) => <option key={p.id} value={p.id}>{p.nome} · {CATEGORIAS[p.categoria]}</option>)}</select>
                </Campo>
                <Campo rotulo="Serviço que presta à frota"><input name="categoria" className={classeInput} placeholder="oficina, lavação, lataria..." /></Campo>
                <Botao className="w-full">Vincular</Botao>
              </form>
            </Cartao>
            <Cartao>
              <Subtitulo>Convidar quem não está no app</Subtitulo>
              <form action={convidarParceiroAction} className="space-y-2">
                <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
                <Campo rotulo="WhatsApp ou e-mail"><input name="contato" className={classeInput} /></Campo>
                <Campo rotulo="Tipo"><input name="categoria" className={classeInput} placeholder="oficina, proteção veicular..." /></Campo>
                <Botao variante="secundario" className="w-full">Enviar convite</Botao>
              </form>
            </Cartao>
          </div>
        )}
      </div>
    </>
  );
}
