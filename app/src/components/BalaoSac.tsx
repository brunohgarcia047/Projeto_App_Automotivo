"use client";

import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { enviarSacAction, marcarSacLidasAction } from "@/actions/sac";
import { CATEGORIAS_SAC, type ConversaSac, type ResultadoSac } from "@/lib/sac-tipos";

interface Props { nomeLogado: string | null; whatsapp: string | null; conversas: ConversaSac[]; naoLidas: number; nomeApp: string }

const campo = "w-full rounded-xl border border-borda bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-suave/70 focus:border-primaria focus:outline-none focus:ring-2 focus:ring-primaria/30";

// Balão fixo "SAC": clientes, prestadores e frotistas falam com o administrador sem sair do app.
export default function BalaoSac({ nomeLogado, whatsapp, conversas, naoLidas, nomeApp }: Props) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const [lidas, setLidas] = useState(false);
  const [estado, enviar, enviando] = useActionState<ResultadoSac | null, FormData>(enviarSacAction, null);
  const [dispensado, setDispensado] = useState<ResultadoSac | null>(null); // "enviar outra": esconde o agradecimento

  if (caminho.startsWith("/admin") || caminho.startsWith("/api")) return null; // o administrador tem a própria caixa de entrada

  function alternar() {
    if (!aberto && naoLidas > 0 && !lidas) { setLidas(true); void marcarSacLidasAction(); }
    setAberto(!aberto);
  }
  const zap = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá! Vim pelo app ${nomeApp}.`)}` : null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      <section hidden={!aberto} role="dialog" aria-label="Fale com a gente (SAC)"
        className="pointer-events-auto max-h-[75vh] w-[min(92vw,380px)] overflow-y-auto rounded-2xl border border-borda bg-superficie p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-texto"><IconeChat /> Fale com a gente</h2>
          <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="flex h-8 w-8 items-center justify-center rounded-full bg-superficie-2 text-lg leading-none text-texto">×</button>
        </div>
        {zap && <a href={zap} target="_blank" rel="noopener noreferrer" className="mb-3 block rounded-xl border border-primaria px-4 py-2 text-center text-sm font-semibold text-primaria hover:bg-primaria/10">Falar pelo WhatsApp</a>}

        {conversas.length > 0 && (
          <div className="mb-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Suas mensagens</p>
            {conversas.map((c) => (
              <div key={c.id} className="rounded-xl bg-superficie-2 p-3 text-sm text-texto">
                <p className="font-semibold">Você: <span className="font-normal">{c.mensagem}</span></p>
                {c.resposta ? <p className="mt-1 rounded-lg bg-superficie p-2"><b className="text-primaria">Resposta:</b> {c.resposta}</p> : <p className="mt-1 text-xs text-texto-suave">Aguardando resposta…</p>}
              </div>
            ))}
          </div>
        )}

        {estado?.ok && estado !== dispensado ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-700">
            {estado.mensagem}
            <button type="button" onClick={() => setDispensado(estado)} className="mt-3 block w-full rounded-xl border border-borda bg-superficie px-3 py-2 text-sm font-semibold text-texto">Enviar outra mensagem</button>
          </div>
        ) : (
          <form action={enviar} className="space-y-3">
            <input type="hidden" name="pagina" value={caminho} />
            {/* campo-armadilha: pessoas não veem, robôs preenchem */}
            <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            {nomeLogado ? <p className="text-sm text-texto-suave">Enviando como <b className="text-texto">{nomeLogado}</b>.</p> : (
              <>
                <input name="nome" required maxLength={80} placeholder="Seu nome" aria-label="Seu nome" className={campo} />
                <input name="contato" required maxLength={120} placeholder="Seu WhatsApp ou e-mail" aria-label="Seu WhatsApp ou e-mail" className={campo} />
              </>
            )}
            <select name="categoria" defaultValue="duvida" aria-label="Assunto" className={campo}>{Object.entries(CATEGORIAS_SAC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <textarea name="mensagem" required minLength={5} maxLength={1000} rows={4} placeholder="Escreva aqui a sua mensagem" aria-label="Mensagem" className={campo} />
            {estado && !estado.ok && estado !== dispensado && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-700">{estado.mensagem}</p>}
            <button disabled={enviando} className="w-full rounded-xl bg-primaria px-4 py-2 text-sm font-semibold text-primaria-texto transition hover:opacity-90 disabled:opacity-60">{enviando ? "Enviando…" : "Enviar mensagem"}</button>
          </form>
        )}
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
