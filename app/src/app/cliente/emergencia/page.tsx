import Link from "next/link";
import { pedirEmergencia } from "@/actions/cliente";
import { listarVeiculosDoCliente, obterCliente, prestadoresEmergencia } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { EMERGENCIAS, type TipoEmergencia } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Estrelas, Titulo, Vazio, classeInput } from "@/components/ui";
import { estatisticasPrestador } from "@/lib/repo";

export default async function EmergenciaPage(props: PageProps<"/cliente/emergencia">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const tipo = (typeof sp.tipo === "string" && sp.tipo in EMERGENCIAS ? sp.tipo : undefined) as TipoEmergencia | undefined;
  const veiculos = listarVeiculosDoCliente(s.id);
  const opcoes = tipo ? prestadoresEmergencia(tipo, cliente) : [];
  const hora = new Date().getHours();
  const dia = new Date().getDay();

  return (
    <>
      <Titulo sub={`Sua localização (GPS simulado): ${cliente.cidade}. Escolha o tipo de problema, veja quem está perto e o valor tabelado.`}>
        <span className="text-red-500">●</span> Emergência
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(EMERGENCIAS) as TipoEmergencia[]).map((t) => (
          <Link
            key={t}
            href={`/cliente/emergencia?tipo=${t}`}
            className={`rounded-xl border p-3 text-center text-sm font-semibold ${tipo === t ? "border-red-500 bg-red-500/15 text-texto" : "border-borda bg-superficie text-texto hover:border-red-400"}`}
          >
            {EMERGENCIAS[t].nome}
            <span className="mt-1 block text-xs font-normal text-texto-suave">{EMERGENCIAS[t].descricao}</span>
          </Link>
        ))}
      </div>

      {tipo && (
        <>
          {(hora >= 22 || hora < 6 || dia === 0 || dia === 6) && (
            <Aviso tipo="info">Tarifa com adicional {hora >= 22 || hora < 6 ? "noturno" : "de fim de semana"} (tabela do app, com teto).</Aviso>
          )}
          {opcoes.length === 0 ? (
            <Vazio>Nenhum prestador disponível para {EMERGENCIAS[tipo].nome.toLowerCase()} agora.</Vazio>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {opcoes.map((p) => {
                const stats = estatisticasPrestador(p.id);
                return (
                  <Cartao key={p.id}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-lg font-semibold">{p.nome}</div>
                        <div className="text-xs text-texto-suave">{p.distancia} km · chega em ~{Math.max(10, Math.round(p.distancia * 4))} min · {p.telefone}</div>
                        <Estrelas nota={stats.mediaAvaliacao} />
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primaria">{moeda(p.preco)}</div>
                        <div className="text-xs text-texto-suave">{tipo === "guincho" ? "saída + km (ida e volta)" : "valor tabelado"}</div>
                      </div>
                    </div>
                    <form action={pedirEmergencia} className="mt-3 space-y-2">
                      <input type="hidden" name="tipo" value={tipo} />
                      <input type="hidden" name="prestador_id" value={p.id} />
                      <Campo rotulo="Veículo">
                        <select name="veiculo_id" className={classeInput}>
                          {veiculos.map((v) => (
                            <option key={v.id} value={v.id}>{v.marca} {v.modelo} ({v.placa})</option>
                          ))}
                        </select>
                      </Campo>
                      {tipo === "guincho" && (
                        <Campo rotulo="Destino">
                          <select name="destino" className={classeInput}>
                            <option value="oficina mais próxima">Oficina parceira mais próxima</option>
                            <option value="minha casa">Minha casa</option>
                            <option value="oficina favorita">Minha oficina favorita</option>
                          </select>
                        </Campo>
                      )}
                      <Campo rotulo="O que aconteceu?">
                        <input name="descricao" className={classeInput} placeholder="Ex.: carro parou na BR-101 km 210" />
                      </Campo>
                      <Botao variante="perigo" className="w-full">Chamar agora</Botao>
                      <p className="text-xs text-texto-suave">
                        O prestador recebe a corrida com endereço, destino, km e ganho, e tem alguns minutos para aceitar. Pagamento retido até a entrega.
                      </p>
                    </form>
                  </Cartao>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
