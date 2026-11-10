import Link from "next/link";
import { sair } from "@/actions/sessao";

export function Navegacao({
  titulo,
  usuario,
  links,
}: {
  titulo: string;
  usuario: string;
  links: { href: string; rotulo: string }[];
}) {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href={links[0]?.href ?? "/"} className="text-lg font-bold text-blue-700">
            AutoApp <span className="text-xs font-normal text-zinc-500">{titulo}</span>
          </Link>
          <nav className="flex gap-4 text-sm">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-zinc-700 hover:text-blue-700">
                {l.rotulo}
              </Link>
            ))}
          </nav>
        </div>
        <form action={sair} className="flex items-center gap-3 text-sm">
          <span className="text-zinc-600">{usuario}</span>
          <button className="rounded-lg border border-zinc-300 px-3 py-1 text-zinc-700 hover:bg-zinc-50">Sair</button>
        </form>
      </div>
    </header>
  );
}
