import Link from "next/link";

// Abas internas de uma área (ex.: Locação). A aba ativa é destacada.
export function SubNav({ itens, ativo }: { itens: { href: string; rotulo: string }[]; ativo: string }) {
  return (
    <div className="mb-6 flex flex-wrap gap-2 border-b border-borda pb-3 text-sm">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} className={`rounded-lg px-3 py-1.5 ${ativo === i.href ? "bg-primaria font-semibold text-primaria-texto" : "border border-borda bg-superficie hover:bg-superficie-2"}`}>
          {i.rotulo}
        </Link>
      ))}
    </div>
  );
}

export const ABAS_LOCACAO = [
  { href: "/frota/locacao", rotulo: "Visão geral" },
  { href: "/frota/locacao/solicitacoes", rotulo: "Clientes e liberações" },
  { href: "/frota/locacao/contratos", rotulo: "Contratos" },
  { href: "/frota/locacao/pagamentos", rotulo: "Pagamentos" },
  { href: "/frota/locacao/limite-km", rotulo: "Limite de km e óleo" },
  { href: "/frota/locacao/manutencao", rotulo: "Manutenção" },
  { href: "/frota/locacao/devolucao", rotulo: "Devolução e troca" },
  { href: "/frota/locacao/entrada", rotulo: "Entrada de veículo" },
  { href: "/frota/locacao/proprietarios", rotulo: "Proprietários" },
  { href: "/frota/locacao/config", rotulo: "Configurações" },
];
