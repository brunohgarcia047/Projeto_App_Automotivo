import Link from "next/link";
import { quadroViaturas, type CorViatura } from "@/lib/frota-pm";
import { exigirFrota } from "@/lib/sessao-frota";
import { STATUS_VEICULO_LABEL } from "@/lib/frota-tipos";
import { Etiqueta, Titulo } from "@/components/ui";

const COLUNAS: { cor: CorViatura; titulo: string; classe: string; ponto: string }[] = [
  { cor: "verde", titulo: "Verde: em condições", classe: "border-emerald-500/40", ponto: "bg-emerald-500" },
  { cor: "amarelo", titulo: "Amarelo: manutenção próxima", classe: "border-amber-400/60", ponto: "bg-amber-400" },
  { cor: "vermelho", titulo: "Vermelho: em manutenção ou parada", classe: "border-red-500/60", ponto: "bg-red-500" },
  { cor: "cinza", titulo: "Cinza: aguardando liberação (licitação)", classe: "border-zinc-500/60", ponto: "bg-zinc-400" },
];

// Quadro kanban do mecânico do batalhão: cada placa é um cartão.
export default async function PainelViaturasPage() {
  const ctx = await exigirFrota({ modulo: "turno" });
  const quadro = quadroViaturas(ctx.frota);
  return (
    <>
      <Titulo sub="Todas as viaturas do batalhão. Verde: em condições. Amarelo: manutenção próxima (pela média de km e pelo prazo de liberação). Vermelho: em manutenção, parada ou PANE. Cinza: aguardando liberação da licitação.">Quadro das viaturas</Titulo>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUNAS.map((c) => {
          const cartoes = quadro.filter((q) => q.cor === c.cor);
          return (
            <section key={c.cor} className={`rounded-xl border-2 bg-superficie-2/40 p-3 ${c.classe}`}>
              <h2 className="mb-3 flex items-center justify-between text-sm font-bold">
                <span className="flex items-center gap-2"><span className={`inline-block h-3 w-3 rounded-full ${c.ponto}`} />{c.titulo}</span>
                <span className="rounded-full bg-superficie px-2 py-0.5 text-xs">{cartoes.length}</span>
              </h2>
              <div className="space-y-2">
                {cartoes.length === 0 && <p className="text-xs text-texto-suave">Nenhuma.</p>}
                {cartoes.map((q) => (
                  <Link key={q.veiculo.id} href={`/frota/veiculos/${q.veiculo.id}`} className={`block rounded-lg border bg-superficie p-3 text-sm hover:border-primaria ${q.pane ? "border-red-500" : "border-borda"}`}>
                    <div className="flex items-start justify-between">
                      <span className="text-base font-bold">{q.veiculo.placa}</span>
                      <span className="flex gap-1">{q.pane && <Etiqueta cor="red">PANE</Etiqueta>}<Etiqueta>{STATUS_VEICULO_LABEL[q.veiculo.status].split(" (")[0]}</Etiqueta></span>
                    </div>
                    <div className="text-xs text-texto-suave">{q.veiculo.marca} {q.veiculo.modelo} · {q.veiculo.km_atual.toLocaleString("pt-BR")} km</div>
                    <div className="mt-1 text-xs">{q.motivo}</div>
                    {q.motorista && <div className="text-xs text-texto-suave">Com: {q.motorista}</div>}
                    {q.diasParada !== null && <div className="text-xs font-semibold">Há {q.diasParada} dia(s) neste status</div>}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
