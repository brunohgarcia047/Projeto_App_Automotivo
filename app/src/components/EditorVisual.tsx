"use client";

// Editor visual (só no modo de desenvolvimento, nunca aparece para clientes).
// Permite editar textos, apagar e mover elementos direto na tela.
// As mudanças ficam gravadas no navegador e, ao clicar em "Salvar",
// vão para app/data/edicoes-visuais.json para serem aplicadas no código.

import { useEffect, useRef, useState } from "react";

type Ferramenta = "texto" | "mover" | "apagar";
type Mudanca = {
  id: number;
  tipo: Ferramenta;
  pagina: string;
  seletor: string;
  original?: string;
  novo?: string;
  alvoSeletor?: string;
  alvoTexto?: string;
  posicao?: "antes" | "depois";
  quando: string;
};

const CHAVE = "autoapp_edicoes_visuais";

function ler(): Mudanca[] {
  try { return JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch { return []; }
}
function gravar(l: Mudanca[]) {
  try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch {}
}

function seletorDe(el: Element): string {
  const partes: string[] = [];
  let atual: Element | null = el;
  while (atual && atual !== document.body) {
    const pai: Element | null = atual.parentElement;
    if (!pai) break;
    const tag = atual.tagName.toLowerCase();
    const irmaos = Array.from(pai.children).filter((c) => c.tagName === atual!.tagName);
    partes.unshift(irmaos.length > 1 ? `${tag}:nth-of-type(${irmaos.indexOf(atual) + 1})` : tag);
    atual = pai;
  }
  return "body > " + partes.join(" > ");
}

function textoCurto(el: Element | null) {
  return (el as HTMLElement | null)?.innerText?.replace(/\s+/g, " ").trim().slice(0, 200) || "";
}

function dentroDoEditor(el: EventTarget | null) {
  return el instanceof Element && !!el.closest("[data-editor-visual]");
}

function aplicar(lista: Mudanca[]) {
  const pagina = location.pathname;
  for (const m of lista) {
    if (m.pagina !== pagina) continue;
    try {
      const el = document.querySelector(m.seletor) as HTMLElement | null;
      if (!el) continue;
      if (m.tipo === "texto" && m.novo !== undefined && el.innerText !== m.novo) el.innerText = m.novo;
      if (m.tipo === "apagar") el.style.display = "none";
      if (m.tipo === "mover" && m.alvoSeletor) {
        const alvo = document.querySelector(m.alvoSeletor);
        if (alvo && alvo !== el) alvo.parentElement?.insertBefore(el, m.posicao === "depois" ? alvo.nextSibling : alvo);
      }
    } catch {}
  }
}

export default function EditorVisual() {
  const [ligado, setLigado] = useState(false);
  const [ferramenta, setFerramenta] = useState<Ferramenta>("texto");
  const [lista, setLista] = useState<Mudanca[]>([]);
  const [aviso, setAviso] = useState("");
  const selecionado = useRef<HTMLElement | null>(null);
  const realce = useRef<HTMLElement | null>(null);

  useEffect(() => { setLista(ler()); }, []);

  // Reaplica as mudanças quando a tela muda ou recarrega.
  useEffect(() => {
    let ultima = "";
    const t = setInterval(() => {
      if (location.pathname !== ultima) { ultima = location.pathname; setTimeout(() => aplicar(ler()), 400); }
    }, 500);
    return () => clearInterval(t);
  }, []);

  function registrar(m: Omit<Mudanca, "id" | "quando" | "pagina">) {
    const nova: Mudanca = { ...m, id: Date.now(), pagina: location.pathname, quando: new Date().toISOString() };
    const l = [...ler(), nova];
    gravar(l);
    setLista(l);
  }

  useEffect(() => {
    if (!ligado) return;

    const sobre = (e: MouseEvent) => {
      if (dentroDoEditor(e.target)) return;
      const el = e.target as HTMLElement;
      if (realce.current && realce.current !== selecionado.current) realce.current.style.outline = "";
      if (el !== selecionado.current) el.style.outline = `2px dashed ${ferramenta === "apagar" ? "#e11d48" : ferramenta === "mover" ? "#2563eb" : "#16a34a"}`;
      realce.current = el;
    };

    const clique = (e: MouseEvent) => {
      if (dentroDoEditor(e.target)) return;
      const el = e.target as HTMLElement;
      if (el.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();

      if (ferramenta === "apagar") {
        registrar({ tipo: "apagar", seletor: seletorDe(el), original: textoCurto(el) });
        el.style.outline = "";
        el.style.display = "none";
        return;
      }

      if (ferramenta === "texto") {
        const original = el.innerText;
        const seletor = seletorDe(el);
        el.contentEditable = "true";
        el.style.outline = "2px solid #16a34a";
        el.focus();
        const fim = () => {
          el.contentEditable = "false";
          el.style.outline = "";
          el.removeEventListener("blur", fim);
          el.removeEventListener("keydown", tecla);
          if (el.innerText !== original) registrar({ tipo: "texto", seletor, original, novo: el.innerText });
        };
        const tecla = (k: KeyboardEvent) => {
          if (k.key === "Enter" && !k.shiftKey) { k.preventDefault(); el.blur(); }
          if (k.key === "Escape") { el.innerText = original; el.blur(); }
        };
        el.addEventListener("blur", fim);
        el.addEventListener("keydown", tecla);
        return;
      }

      // mover: 1º clique escolhe o elemento, 2º clique escolhe onde colocar
      if (!selecionado.current) {
        selecionado.current = el;
        el.style.outline = "3px solid #2563eb";
        setAviso("Agora clique onde quer colocar (metade de cima = antes, metade de baixo = depois). Esc cancela.");
        return;
      }
      const origem = selecionado.current;
      selecionado.current = null;
      origem.style.outline = "";
      setAviso("");
      if (origem === el || origem.contains(el)) return;
      const r = el.getBoundingClientRect();
      const posicao: "antes" | "depois" = e.clientY > r.top + r.height / 2 ? "depois" : "antes";
      const seletor = seletorDe(origem);
      const alvoSeletor = seletorDe(el);
      registrar({ tipo: "mover", seletor, original: textoCurto(origem), alvoSeletor, alvoTexto: textoCurto(el), posicao });
      el.parentElement?.insertBefore(origem, posicao === "depois" ? el.nextSibling : el);
    };

    const esc = (k: KeyboardEvent) => {
      if (k.key === "Escape" && selecionado.current) {
        selecionado.current.style.outline = "";
        selecionado.current = null;
        setAviso("");
      }
    };

    document.addEventListener("mouseover", sobre, true);
    document.addEventListener("click", clique, true);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("mouseover", sobre, true);
      document.removeEventListener("click", clique, true);
      document.removeEventListener("keydown", esc, true);
      if (realce.current) realce.current.style.outline = "";
    };
  }, [ligado, ferramenta]);

  function desfazer() {
    const l = ler();
    l.pop();
    gravar(l);
    setLista(l);
    location.reload();
  }

  async function salvar() {
    const l = ler();
    try {
      const r = await fetch("/api/editor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(l) });
      setAviso(r.ok ? `Salvo: ${l.length} mudança(s) gravadas para aplicar no código.` : "Erro ao salvar.");
    } catch { setAviso("Erro ao salvar."); }
    setTimeout(() => setAviso(""), 5000);
  }

  const botao = (ativo: boolean, cor = "#111827"): React.CSSProperties => ({
    padding: "6px 10px", borderRadius: 8, border: "1px solid #d1d5db", cursor: "pointer", fontSize: 13, fontWeight: 600,
    background: ativo ? cor : "#fff", color: ativo ? "#fff" : "#111827",
  });

  return (
    <div data-editor-visual style={{ position: "fixed", right: 16, bottom: 16, zIndex: 99999, fontFamily: "system-ui, sans-serif" }}>
      {aviso && <div style={{ marginBottom: 8, maxWidth: 360, background: "#111827", color: "#fff", padding: "8px 12px", borderRadius: 8, fontSize: 13 }}>{aviso}</div>}
      <div style={{ display: "flex", gap: 6, alignItems: "center", background: "#f9fafb", padding: 8, borderRadius: 12, boxShadow: "0 4px 16px rgba(0,0,0,.25)", flexWrap: "wrap", maxWidth: 520 }}>
        <button style={botao(ligado, "#16a34a")} onClick={() => setLigado(!ligado)}>{ligado ? "✏️ Editando (clique p/ navegar)" : "✏️ Modo edição"}</button>
        {ligado && (
          <>
            <button style={botao(ferramenta === "texto", "#16a34a")} onClick={() => setFerramenta("texto")}>Texto</button>
            <button style={botao(ferramenta === "mover", "#2563eb")} onClick={() => setFerramenta("mover")}>Mover</button>
            <button style={botao(ferramenta === "apagar", "#e11d48")} onClick={() => setFerramenta("apagar")}>Apagar</button>
          </>
        )}
        <button style={botao(false)} onClick={desfazer} disabled={!lista.length}>↶ Desfazer</button>
        <button style={botao(true, "#111827")} onClick={salvar}>💾 Salvar ({lista.length})</button>
      </div>
    </div>
  );
}
