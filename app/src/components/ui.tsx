// Componentes visuais reutilizáveis (cartão, botão, etiqueta, campo etc.).
import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABEL, type StatusOS } from "@/lib/tipos";

export function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-zinc-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-semibold text-zinc-900">{children}</h1>
      {sub && <p className="mt-1 text-sm text-zinc-500">{sub}</p>}
    </div>
  );
}

export function Subtitulo({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-semibold text-zinc-800">{children}</h2>;
}

type Variante = "primario" | "secundario" | "perigo" | "sucesso";
const estilos: Record<Variante, string> = {
  primario: "bg-blue-600 text-white hover:bg-blue-700",
  secundario: "bg-white text-zinc-800 border border-zinc-300 hover:bg-zinc-50",
  perigo: "bg-red-600 text-white hover:bg-red-700",
  sucesso: "bg-emerald-600 text-white hover:bg-emerald-700",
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
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition ${estilos[variante]} ${className}`}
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
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition ${estilos[variante]} ${className}`}
    >
      {children}
    </Link>
  );
}

export function Etiqueta({ children, cor = "zinc" }: { children: ReactNode; cor?: string }) {
  const cores: Record<string, string> = {
    zinc: "bg-zinc-100 text-zinc-700",
    blue: "bg-blue-100 text-blue-700",
    amber: "bg-amber-100 text-amber-800",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
    purple: "bg-purple-100 text-purple-700",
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
      <span className="mb-1 block text-sm font-medium text-zinc-700">{rotulo}</span>
      {children}
      {ajuda && <span className="mt-1 block text-xs text-zinc-500">{ajuda}</span>}
    </label>
  );
}

export const classeInput =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

export function Estrelas({ nota }: { nota: number | null }) {
  if (nota === null) return <span className="text-xs text-zinc-500">Sem avaliações</span>;
  const cheias = Math.round(nota);
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-amber-500">{"★".repeat(cheias)}{"☆".repeat(5 - cheias)}</span>
      <span className="text-zinc-600">{nota.toFixed(1)}</span>
    </span>
  );
}

export function Aviso({ children, tipo = "info" }: { children: ReactNode; tipo?: "info" | "erro" | "sucesso" }) {
  const cls = {
    info: "border-blue-200 bg-blue-50 text-blue-800",
    erro: "border-red-200 bg-red-50 text-red-800",
    sucesso: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tipo];
  return <div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
      {children}
    </div>
  );
}

export function Semaforo({ cor }: { cor: "verde" | "amarelo" | "vermelho" }) {
  const cls = { verde: "bg-emerald-500", amarelo: "bg-amber-400", vermelho: "bg-red-500" }[cor];
  return <span className={`inline-block h-3 w-3 rounded-full ${cls}`} aria-label={cor} />;
}
