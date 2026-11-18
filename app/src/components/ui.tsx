// Componentes visuais reutilizáveis (cartão, botão, etiqueta, campo etc.).
// Usam as cores semânticas do tema (fundo, superficie, primaria...), configuráveis pelo admin.
import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABEL, type StatusOS } from "@/lib/tipos";

export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-borda bg-superficie p-5 shadow-[0_2px_14px_rgba(17,19,24,0.06)] ${className}`}>{children}</div>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold text-texto">{children}</h1>
      {sub && <p className="mt-1 text-sm text-texto-suave">{sub}</p>}
    </div>
  );
}

export function Subtitulo({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-semibold text-texto">{children}</h2>;
}

type Variante = "primario" | "secundario" | "perigo" | "sucesso";
const estilos: Record<Variante, string> = {
  primario: "bg-primaria text-primaria-texto hover:bg-primaria-escura",
  secundario: "bg-superficie text-texto border border-borda shadow-sm hover:bg-superficie-2",
  perigo: "bg-red-600 text-white hover:bg-red-700",
  sucesso: "bg-destaque text-white hover:opacity-90",
};

export function Botao({
  children,
  variante = "primario",
  tipo = "submit",
  className = "",
  name,
  value,
}: {
  children: ReactNode;
  variante?: Variante;
  tipo?: "submit" | "button";
  className?: string;
  name?: string;
  value?: string;
}) {
  return (
    <button
      type={tipo}
      name={name}
      value={value}
      className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition ${estilos[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

export function BotaoLink({
  href,
  children,
  variante = "primario",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variante?: Variante;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition ${estilos[variante]} ${className}`}
    >
      {children}
    </Link>
  );
}

export function Etiqueta({ children, cor = "zinc" }: { children: ReactNode; cor?: string }) {
  const cores: Record<string, string> = {
    zinc: "bg-superficie-2 text-texto border border-borda",
    blue: "bg-blue-500/10 text-blue-700 border border-blue-500/25",
    amber: "bg-amber-400/15 text-amber-700 border border-amber-500/30",
    green: "bg-emerald-500/10 text-emerald-700 border border-emerald-500/25",
    red: "bg-red-500/10 text-red-700 border border-red-500/25",
    purple: "bg-purple-500/10 text-purple-700 border border-purple-500/25",
    primaria: "bg-primaria text-primaria-texto",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${cores[cor] ?? cores.zinc}`}>
      {children}
    </span>
  );
}

export function EtiquetaStatus({ status }: { status: StatusOS }) {
  const cor: Record<StatusOS, string> = {
    solicitada: "amber",
    confirmada: "blue",
    recusada: "red",
    orcamento_enviado: "purple",
    orcamento_aprovado: "blue",
    orcamento_recusado: "red",
    em_andamento: "blue",
    retificacao_pendente: "amber",
    pronta: "purple",
    concluida: "green",
    cancelada: "zinc",
  };
  return <Etiqueta cor={cor[status]}>{STATUS_LABEL[status]}</Etiqueta>;
}

export function Campo({
  rotulo,
  children,
  ajuda,
}: {
  rotulo: string;
  children: ReactNode;
  ajuda?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-texto">{rotulo}</span>
      {children}
      {ajuda && <span className="mt-1 block text-xs text-texto-suave">{ajuda}</span>}
    </label>
  );
}

export const classeInput =
  "w-full rounded-xl border border-borda bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-suave/70 focus:border-primaria focus:outline-none focus:ring-2 focus:ring-primaria/30";

export function Estrelas({ nota }: { nota: number | null }) {
  if (nota === null) return <span className="text-xs text-texto-suave">Sem avaliações</span>;
  const cheias = Math.round(nota);
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-primaria">{"★".repeat(cheias)}{"☆".repeat(5 - cheias)}</span>
      <span className="text-texto-suave">{nota.toFixed(1)}</span>
    </span>
  );
}

export function Aviso({ children, tipo = "info" }: { children: ReactNode; tipo?: "info" | "erro" | "sucesso" }) {
  const cls = {
    info: "border-primaria/40 bg-primaria/10 text-texto",
    erro: "border-red-500/30 bg-red-500/10 text-red-700",
    sucesso: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
  }[tipo];
  return <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-borda p-8 text-center text-sm text-texto-suave">
      {children}
    </div>
  );
}

export function Semaforo({ cor }: { cor: "verde" | "amarelo" | "vermelho" }) {
  const cls = { verde: "bg-emerald-500", amarelo: "bg-amber-400", vermelho: "bg-red-500" }[cor];
  return <span className={`inline-block h-3 w-3 rounded-full ${cls}`} aria-label={cor} />;
}

export function Logo({ nome, tamanho = "md" }: { nome: string; tamanho?: "md" | "lg" }) {
  return (
    <span className="inline-flex flex-col">
      <span className={`logo-racing text-texto ${tamanho === "lg" ? "text-5xl" : "text-xl"}`}>{nome}</span>
      <span className={`logo-faixa ${tamanho === "lg" ? "mt-1 w-40" : "w-16"}`} />
    </span>
  );
}

export function Estatistica({ rotulo, valor, destaque = false }: { rotulo: string; valor: ReactNode; destaque?: boolean }) {
  return (
    <Cartao className="py-4">
      <div className="text-xs text-texto-suave">{rotulo}</div>
      <div className={`text-2xl font-bold ${destaque ? "text-primaria" : "text-texto"}`}>{valor}</div>
    </Cartao>
  );
}
