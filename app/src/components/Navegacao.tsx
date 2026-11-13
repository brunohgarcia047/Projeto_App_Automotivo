import Link from "next/link";
import { sair } from "@/actions/sessao";
import { obterConfig } from "@/lib/db";
import { Logo } from "./ui";

export function Navegacao({
  titulo,
  usuario,
  links,
}: {
  titulo: string;
  usuario: string;
  links: { href: string; rotulo: string }[];
}) {
  const cfg = obterConfig();
  return (
    <header className="sticky top-0 z-20 border-b border-borda bg-superficie/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href={links[0]?.href ?? "/"} className="flex items-center gap-2">
            <Logo nome={cfg.nome_app} />
            <span className="text-xs font-medium uppercase tracking-wide text-texto-suave">{titulo}</span>
          </Link>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-texto-suave hover:text-primaria">
                {l.rotulo}
              </Link>
            ))}
          </nav>
        </div>
        <form action={sair} className="flex items-center gap-3 text-sm">
          <span className="text-texto-suave">{usuario}</span>
          <button className="rounded-lg border border-borda px-3 py-1 text-texto hover:bg-superficie-2">Sair</button>
        </form>
      </div>
    </header>
  );
}
