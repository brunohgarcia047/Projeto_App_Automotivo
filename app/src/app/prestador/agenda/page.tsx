import Link from "next/link";
import { listarOSDoPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { Cartao, EtiquetaStatus, Titulo, Vazio } from "@/components/ui";

export default async function AgendaPage() {
  const s = await exigirSessao("prestador");
  const ordens = listarOSDoPrestador(s.id)
    .filter((o) => !["recusada", "cancelada", "concluida"].includes(o.status))
    .sort((a, b) => a.data_agendada.localeCompare(b.data_agendada));

  const porDia = new Map<string, typeof ordens>();
  for (const o of ordens) {
    const lista = porDia.get(o.data_agendada) ?? [];
    lista.push(o);
    porDia.set(o.data_agendada, lista);
  }

  return (
    <>
      <Titulo sub="Pedidos confirmados bloqueiam o horário automaticamente. Versão simples: um bloco por dia.">
        Agenda
      </Titulo>
      {porDia.size === 0 ? (
        <Vazio>Nenhum atendimento agendado.</Vazio>
      ) : (
        <div className="space-y-4">
          {[...porDia.entries()].map(([dia, lista]) => (
            <Cartao key={dia}>
              <div className="mb-2 font-semibold">{dataBr(dia)}</div>
              <ul className="divide-y divide-borda text-sm">
                {lista.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-2">
                    <Link href={`/prestador/os/${o.id}`} className="text-primaria hover:underline">
                      OS #{o.id} · {o.servico?.nome ?? "Diagnóstico"} · {o.veiculo.marca} {o.veiculo.modelo}
                    </Link>
                    <span className="flex items-center gap-2 text-xs text-texto-suave">
                      {o.servico ? `${o.servico.tempo_padrao_h} h` : "a definir"} <EtiquetaStatus status={o.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
