import { responderSacAction, resolverSacAction, apagarSacAction } from "@/actions/sac";
import { db } from "@/lib/db";
import { dataHoraBr } from "@/lib/orcamento";
import { CATEGORIAS_SAC } from "@/lib/sac-tipos";
import { Aviso, Botao, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

interface Msg { id: number; perfil: string; usuario_id: number | null; nome: string; contato: string; categoria: string; mensagem: string; pagina: string; status: string; resposta: string; respondida_em: string; criado_em: string }

const PERFIL: Record<string, string> = { cliente: "Cliente", prestador: "Prestador", frota: "Frotista", visitante: "Visitante" };
const COR: Record<string, string> = { nova: "amber", respondida: "emerald", resolvida: "zinc" };
const ROTULO: Record<string, string> = { nova: "Nova", respondida: "Respondida", resolvida: "Resolvida" };

function whatsapp(contato: string): string | null {
  const d = contato.replace(/\D/g, "");
  return d.length >= 10 && !contato.includes("@") ? `https://wa.me/${d.length <= 11 ? "55" + d : d}` : null;
}

// Mensagens que clientes, prestadores e frotistas mandam pelo balão SAC. Quem estava logado vê a resposta no próprio balão.
export default async function MensagensPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams;
  const msgs = db().prepare(
    `SELECT * FROM sac_mensagens ORDER BY CASE status WHEN 'nova' THEN 0 WHEN 'respondida' THEN 1 ELSE 2 END, criado_em DESC LIMIT 200`).all() as unknown as Msg[];
  const novas = msgs.filter((m) => m.status === "nova").length;
  return (
    <>
      <Titulo sub={novas ? `${novas} aguardando resposta` : "Nenhuma aguardando resposta"}>Mensagens (SAC)</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.ok && <Aviso tipo="sucesso">{String(sp.ok)}</Aviso>}
      <p className="mb-4 text-sm text-texto-suave">Quem estava logado vê a sua resposta dentro do balão; quem não estava, você responde pelo WhatsApp ou e-mail informado.</p>
      {msgs.length === 0 ? <Vazio>Nenhuma mensagem ainda. Quando alguém escrever pelo balão SAC, ela aparece aqui.</Vazio> : (
        <div className="space-y-4">
          {msgs.map((m) => (
            <Cartao key={m.id} className={m.status === "resolvida" ? "opacity-70" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-texto">{m.nome} <span className="text-sm font-normal text-texto-suave">· {PERFIL[m.perfil] ?? m.perfil} · {CATEGORIAS_SAC[m.categoria] ?? m.categoria}</span></p>
                  <p className="text-xs text-texto-suave">{dataHoraBr(m.criado_em)}{m.pagina ? ` · na tela ${m.pagina}` : ""}</p>
                  {m.contato && <p className="text-sm text-texto">Contato: <b>{m.contato}</b>{whatsapp(m.contato) && <> · <a href={whatsapp(m.contato)!} target="_blank" rel="noopener noreferrer" className="font-semibold text-primaria underline">abrir no WhatsApp</a></>}</p>}
                </div>
                <Etiqueta cor={COR[m.status]}>{ROTULO[m.status]}</Etiqueta>
              </div>
              <p className="mt-3 whitespace-pre-line rounded-xl bg-superficie-2 p-3 text-sm text-texto">{m.mensagem}</p>
              {m.resposta && <p className="mt-2 whitespace-pre-line rounded-xl border border-primaria/30 p-3 text-sm text-texto"><b className="text-primaria">Sua resposta</b> ({dataHoraBr(m.respondida_em)}): {m.resposta}</p>}
              <form action={responderSacAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={m.id} />
                <textarea name="resposta" required minLength={2} maxLength={1000} rows={2} placeholder={m.resposta ? "Escrever outra resposta…" : "Escreva a resposta…"} aria-label="Resposta" className={`${classeInput} min-w-[220px] flex-1`} />
                <Botao>{m.resposta ? "Responder de novo" : "Responder"}</Botao>
              </form>
              <div className="mt-2 flex gap-2">
                {m.status !== "resolvida" && <form action={resolverSacAction}><input type="hidden" name="id" value={m.id} /><Botao variante="secundario">Marcar como resolvida</Botao></form>}
                <form action={apagarSacAction}><input type="hidden" name="id" value={m.id} /><Botao variante="perigo">Apagar</Botao></form>
              </div>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
