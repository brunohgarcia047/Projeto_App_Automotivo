"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { enviarSacAction, marcarSacLidasAction } from "@/actions/sac";
import { CATEGORIAS_SAC, type ConversaSac, type ResultadoSac } from "@/lib/sac-tipos";

interface Props { nomeLogado: string | null; conversas: ConversaSac[]; naoLidas: number; nomeApp: string }

const campo = "w-full rounded-xl border border-borda bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-suave/70 focus:border-primaria focus:outline-none focus:ring-2 focus:ring-primaria/30";

// Balão fixo "SAC": conversa de verdade com o administrador, dentro do app (sem WhatsApp).
export default function BalaoSac({ nomeLogado, conversas, naoLidas }: Props) {
  const caminho = usePathname();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [lidas, setLidas] = useState(false);
  const [novoAssunto, setNovoAssunto] = useState(false);
  const [estado, enviar, enviando] = useActionState<ResultadoSac | null, FormData>(enviarSacAction, null);
  const [formKey, setFormKey] = useState(0);
  const fim = useRef<HTMLDivElement>(null);
  const ultima = conversas.length ? conversas[conversas.length - 1] : null;
  const continuando = ultima && ultima.status !== "resolvida" && !novoAssunto ? ultima : null;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (estado?.ok) { setFormKey((k) => k + 1); setNovoAssunto(false); }
  }, [estado]);

  // enquanto o balão está aberto, busca respostas novas a cada 15 segundos
  useEffect(() => {
    if (!aberto) return;
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 15000);
    return () => clearInterval(t);
  }, [aberto, router]);

  const total = conversas.reduce((s, c) => s + 1 + c.trocas.length, 0);
  useEffect(() => { if (aberto) fim.current?.scrollIntoView({ block: "end" }); }, [aberto, total]);

  if (caminho.startsWith("/admin") || caminho.startsWith("/api")) return null; // o administrador tem a própria caixa de entrada

  function alternar() {
    if (!aberto && naoLidas > 0 && !lidas) { setLidas(true); void marcarSacLidasAction(); }
    setAberto(!aberto);
  }

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      <section hidden={!aberto} role="dialog" aria-label="Fale com a gente (SAC)"
        className="pointer-events-auto max-h-[75vh] w-[min(92vw,380px)] overflow-y-auto rounded-2xl border border-borda bg-superficie p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-texto"><IconeChat /> Fale com a gente</h2>
          <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="flex h-8 w-8 items-center justify-center rounded-full bg-superficie-2 text-lg leading-none text-texto">×</button>
        </div>

        {conversas.length > 0 && (
          <div className="mb-3 space-y-3" aria-label="Suas conversas">
            {conversas.map((c) => (
              <div key={c.id} className="space-y-1.5 text-sm text-texto">
                <p className="text-center text-xs text-texto-suave">{CATEGORIAS_SAC[c.categoria] ?? c.categoria}{c.status === "resolvida" ? " · resolvida" : ""}</p>
                <p className="ml-auto max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-primaria/15 p-2.5">{c.mensagem}</p>
                {c.trocas.map((t, i) => t.autor === "admin"
                  ? <p key={i} className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-superficie-2 p-2.5"><b className="text-primaria">Atendimento:</b> {t.texto}</p>
                  : <p key={i} className="ml-auto max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-primaria/15 p-2.5">{t.texto}</p>)}
                {c.status === "nova" && <p className="text-center text-xs text-texto-suave">Aguardando resposta…</p>}
              </div>
            ))}
            <div ref={fim} />
          </div>
        )}

        <form key={formKey} action={enviar} className="space-y-2">
          <input type="hidden" name="pagina" value={caminho} />
          {continuando && <input type="hidden" name="conversa" value={continuando.id} />}
          {/* campo-armadilha: pessoas não veem, robôs preenchem */}
          <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          {!continuando && (
            <>
              {nomeLogado ? <p className="text-sm text-texto-suave">Enviando como <b className="text-texto">{nomeLogado}</b>.</p> : (
                <>
                  <input name="nome" required maxLength={80} placeholder="Seu nome" aria-label="Seu nome" className={campo} />
                  <input name="contato" required maxLength={120} placeholder="Seu WhatsApp ou e-mail (só para emergências)" aria-label="Seu WhatsApp ou e-mail" className={campo} />
                </>
              )}
              <select name="categoria" defaultValue="duvida" aria-label="Assunto" className={campo}>{Object.entries(CATEGORIAS_SAC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </>
          )}
          <textarea name="mensagem" required minLength={continuando ? 2 : 5} maxLength={1000} rows={continuando ? 2 : 4} placeholder={continuando ? "Escreva a sua resposta…" : "Escreva aqui a sua mensagem"} aria-label="Mensagem" className={campo} />
          {estado?.ok && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700">{estado.mensagem}</p>}
          {estado && !estado.ok && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700">{estado.mensagem}</p>}
          <button disabled={enviando} className="w-full rounded-xl bg-primaria px-4 py-2 text-sm font-semibold text-primaria-texto transition hover:opacity-90 disabled:opacity-60">{enviando ? "Enviando…" : continuando ? "Enviar" : "Enviar mensagem"}</button>
          {ultima && !novoAssunto && <button type="button" onClick={() => setNovoAssunto(true)} className="text-xs font-semibold text-primaria underline">Começar um assunto novo</button>}
          {novoAssunto && <button type="button" onClick={() => setNovoAssunto(false)} className="text-xs font-semibold text-primaria underline">Voltar para a conversa</button>}
        </form>
      </section>

      <button type="button" onClick={alternar} aria-label="Abrir o SAC: fale com a gente" aria-expanded={aberto}
        className="pointer-events-auto relative flex h-14 items-center gap-2 rounded-full bg-primaria px-5 text-primaria-texto shadow-xl ring-4 ring-superficie/80 transition hover:opacity-90">
        <IconeChat />
        <span className="text-sm font-bold">SAC</span>
        {naoLidas > 0 && !lidas && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{naoLidas}</span>}
      </button>
    </div>
  );
}

function IconeChat() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" />
    </svg>
  );
}
