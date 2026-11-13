import { listarPostos, obterCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Cartao, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function PostosPage() {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const postos = listarPostos(cliente);
  const maisBarato = postos.filter((p) => p.gasolina > 0).sort((a, b) => a.gasolina - b.gasolina)[0];

  return (
    <>
      <Titulo sub="Preços atualizados diariamente pelos postos parceiros. Distância a partir de casa ou trabalho. Mapa entra na próxima versão.">
        Postos e eletropostos
      </Titulo>
      {postos.length === 0 ? (
        <Vazio>Nenhum posto parceiro.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {postos.map((p) => (
            <Cartao key={p.id} className={p.prestador.patrocinado ? "border-primaria/60" : ""}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-semibold">{p.prestador.nome}</div>
                  <div className="text-xs text-texto-suave">{p.prestador.cidade} · {p.distancia} km · atualizado {dataHoraBr(p.atualizado_em)}</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.prestador.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
                  {maisBarato?.id === p.id && <Etiqueta cor="green">Gasolina mais barata</Etiqueta>}
                  {p.recarga_eletrica === 1 && <Etiqueta cor="blue">⚡ Recarga elétrica</Etiqueta>}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[["Gasolina", p.gasolina], ["Etanol", p.etanol], ["Diesel", p.diesel]].map(([n, v]) => (
                  <div key={String(n)} className="rounded-lg bg-superficie-2 p-2">
                    <div className="text-xs text-texto-suave">{n}</div>
                    <div className="font-bold text-texto">{Number(v) > 0 ? moeda(Number(v)) : "-"}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-texto-suave">{p.prestador.descricao}</p>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
