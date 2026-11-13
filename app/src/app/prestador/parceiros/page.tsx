import { especialidadesDe, listarPrestadores, obterPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { distanciaKm } from "@/lib/geo";
import { CATEGORIAS } from "@/lib/tipos";
import { Cartao, Etiqueta, Titulo } from "@/components/ui";

export default async function ParceirosPage() {
  const s = await exigirSessao("prestador");
  const eu = obterPrestador(s.id)!;
  const outros = listarPrestadores()
    .filter((p) => p.id !== eu.id)
    .map((p) => ({ ...p, distancia: Math.round(distanciaKm(eu.lat, eu.lng, p.lat, p.lng) * 10) / 10 }))
    .sort((a, b) => a.distancia - b.distancia);

  return (
    <>
      <Titulo sub="Aba visível só a prestadores. Um serviço complementa o outro: combine encaminhamentos e trabalhos em conjunto. Chat interno vem na próxima versão.">
        Parceiros entre prestadores
      </Titulo>
      <div className="grid gap-4 md:grid-cols-2">
        {outros.map((p) => (
          <Cartao key={p.id}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">{p.nome}</div>
                <div className="text-xs text-texto-suave">{CATEGORIAS[p.categoria]} · {p.cidade} · {p.distancia} km</div>
              </div>
              <a href={`tel:${p.telefone.replace(/\D/g, "")}`} className="text-sm text-primaria hover:underline">{p.telefone}</a>
            </div>
            <p className="mt-1 text-sm text-texto">{p.descricao}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {especialidadesDe(p).slice(0, 5).map((e) => (
                <Etiqueta key={e}>{e}</Etiqueta>
              ))}
            </div>
          </Cartao>
        ))}
      </div>
    </>
  );
}
