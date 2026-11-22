import { responderSacAction, resolverSacAction, apagarSacAction } from "@/actions/sac";
import { db } from "@/lib/db";
import { dataHoraBr } from "@/lib/orcamento";
import { CATEGORIAS_SAC, type TrocaSac } from "@/lib/sac-tipos";
import { Aviso, Botao, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

interface Msg { id: number; perfil: string; usuario_id: number | null; nome: string; contato: string; categoria: string; mensagem: string; pagina: string; status: string; criado_em: string }

const PERFIL: Record<string, string> = { cliente: "Cliente", prestador: "Prestador", frota: "Frotista", visitante: "Visitante" };
const COR: Record<string, string> = { nova: "amber", respondida: "emerald", resolvida: "zinc" };
const ROTULO: Record<string, string> = { nova: "Nova", respondida: "Respondida", resolvida: "Resolvida" };

// Conversas do balão SAC. Cada uma mostra o histórico e tem o campo para você responder dentro do app.
export default async function MensagensPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams;
  const msgs = db().prepare(
    `SELECT * FROM sac_mensagens ORDER BY CASE status WHEN 'nova' THEN 0 WHEN 'respondida' THEN 1 ELSE 2 END, atualizado_em DESC LIMIT 100`).all() as unknown as Msg[];
  const novas = msgs.filter((m) => m.status === "nova").length;
  return (
    <>
      <Titulo sub={novas ? `${novas} aguardando resposta` : "Nenhuma aguardando resposta"}>Mensagens (SAC)</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.ok && <Aviso tipo="sucesso">{String(sp.ok)}</Aviso>}
      <p className="mb-4 text-sm text-texto-suave">Escreva a resposta no campo de cada conversa: a pessoa a vê dentro do balão do app (mesmo sem login) e pode responder. Esta tela se atualiza sozinha.</p>
      {msgs.length === 0 ? <Vazio>Nenhuma conversa ainda. Quando alguém escrever pelo balão SAC, ela aparece aqui.</Vazio> : (
        <div className="space-y-4">
          {msgs.map((m) => {
            const trocas = db().prepare("SELECT autor, texto, criado_em FROM sac_trocas WHERE sac_id = ? ORDER BY id").all(m.id) as unknown as TrocaSac[];
            return (
              <Cartao key={m.id} className={m.status === "resolvida" ? "opacity-70" : ""}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-texto">{m.nome} <span className="text-sm font-normal text-texto-suave">· {PERFIL[m.perfil] ?? m.perfil} · {CATEGORIAS_SAC[m.categoria] ?? m.categoria}</span></p>
                    <p className="text-xs text-texto-suave">Começou em {dataHoraBr(m.criado_em)}{m.pagina ? ` · na tela ${m.pagina}` : ""}{m.contato ? ` · contato: ${m.contato}` : ""}</p>
                  </div>
                  <Etiqueta cor={COR[m.status]}>{ROTULO[m.status]}</Etiqueta>
                </div>
                <div className="mt-3 space-y-2">
                  <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-superficie-2 p-3 text-sm text-texto">{m.mensagem}</p>
                  {trocas.map((t, i) => t.autor === "admin"
                    ? <p key={i} className="ml-auto max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm border border-primaria/30 p-3 text-sm text-texto"><b className="text-primaria">Você</b> <span className="text-xs text-texto-suave">{dataHoraBr(t.criado_em)}</span><br />{t.texto}</p>
                    : <p key={i} className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-superficie-2 p-3 text-sm text-texto"><span className="text-xs text-texto-suave">{dataHoraBr(t.criado_em)}</span><br />{t.texto}</p>)}
                </div>
                <form action={responderSacAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={m.id} />
                  <textarea name="resposta" required minLength={2} maxLength={1000} rows={2} placeholder="Escreva a resposta para o cliente…" aria-label="Resposta" className={`${classeInput} min-w-[220px] flex-1`} />
                  <Botao>Responder</Botao>
                </form>
                <div className="mt-2 flex gap-2">
                  {m.status !== "resolvida" && <form action={resolverSacAction}><input type="hidden" name="id" value={m.id} /><Botao variante="secundario">Marcar como resolvida</Botao></form>}
                  <form action={apagarSacAction}><input type="hidden" name="id" value={m.id} /><Botao variante="perigo">Apagar</Botao></form>
                </div>
              </Cartao>
            );
          })}
        </div>
      )}
    </>
  );
}
