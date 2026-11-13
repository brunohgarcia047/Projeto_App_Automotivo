import Link from "next/link";
import { listarChamadasDoCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr } from "@/lib/orcamento";
import { BotaoLink, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function ChamadasPage() {
  const s = await exigirSessao("cliente");
  const chamadas = listarChamadasDoCliente(s.id);
  return (
    <>
      <Titulo sub="Médio reparo de lataria: você descreve o dano com fotos, as latoarias próximas respondem com faixa de valor e teto, e você escolhe.">
        Lataria: leilão reverso
      </Titulo>
      <div className="mb-6">
        <BotaoLink href="/cliente/chamadas/nova">Abrir nova chamada</BotaoLink>
      </div>
      {chamadas.length === 0 ? (
        <Vazio>Nenhuma chamada aberta.</Vazio>
      ) : (
        <div className="space-y-2">
          {chamadas.map((c) => (
            <Link key={c.id} href={`/cliente/chamadas/${c.id}`} className="flex items-center justify-between rounded-lg border border-borda bg-superficie px-4 py-3 hover:bg-superficie-2">
              <div>
                <span className="font-medium">Chamada #{c.id}</span>{" "}
                <span className="text-sm text-texto-suave">{c.descricao.slice(0, 60)}</span>
                <div className="text-xs text-texto-suave">
                  {c.veiculo.marca} {c.veiculo.modelo} · {dataHoraBr(c.criado_em)} · {c.propostas.length} proposta(s)
                </div>
              </div>
              <Etiqueta cor={c.status === "aberta" ? "amber" : "green"}>{c.status === "aberta" ? "Aberta" : "Fechada"}</Etiqueta>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
