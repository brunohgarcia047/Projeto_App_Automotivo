import Link from "next/link";
import { listarChamadasAbertas, obterCliente, obterPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { distanciaKm } from "@/lib/geo";
import { dataHoraBr } from "@/lib/orcamento";
import { Cartao, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function ChamadasPrestadorPage() {
  const s = await exigirSessao("prestador");
  const p = obterPrestador(s.id)!;
  const chamadas = listarChamadasAbertas();
  return (
    <>
      <Titulo sub="Médio reparo por leilão reverso: responda com faixa de valor e teto. O cliente vê avaliação, preço e distância.">
        Chamadas abertas
      </Titulo>
      {chamadas.length === 0 ? (
        <Vazio>Nenhuma chamada aberta no momento.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {chamadas.map((c) => {
            const cliente = obterCliente(c.cliente_id)!;
            const dist = Math.round(distanciaKm(p.lat, p.lng, cliente.lat, cliente.lng) * 10) / 10;
            const minha = c.propostas.find((x) => x.prestador_id === p.id);
            return (
              <Cartao key={c.id}>
                <div className="flex items-start justify-between">
                  <Link href={`/prestador/chamadas/${c.id}`} className="text-lg font-semibold text-primaria hover:underline">
                    Chamada #{c.id}
                  </Link>
                  {minha ? <Etiqueta cor="green">Proposta enviada</Etiqueta> : <Etiqueta cor="amber">Sem proposta</Etiqueta>}
                </div>
                <div className="text-xs text-texto-suave">
                  {c.veiculo.marca} {c.veiculo.modelo} {c.veiculo.ano} · {dist} km · {dataHoraBr(c.criado_em)}
                </div>
                <p className="mt-2 text-sm text-texto">{c.descricao}</p>
                <div className="mt-2 text-xs text-texto-suave">{c.propostas.length} proposta(s) de concorrentes</div>
              </Cartao>
            );
          })}
        </div>
      )}
    </>
  );
}
