import Link from "next/link";
import { alertasDoVeiculo, listarOSDoCliente, listarVeiculosDoCliente, obterCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { PORTES, TIPO_OS_LABEL } from "@/lib/tipos";
import { BotaoLink, Cartao, Etiqueta, EtiquetaStatus, Semaforo, Subtitulo, Titulo, Vazio } from "@/components/ui";

export default async function ClienteHome() {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const veiculos = listarVeiculosDoCliente(s.id);
  const ordens = listarOSDoCliente(s.id).slice(0, 5);

  return (
    <>
      <Titulo sub={`${cliente.cidade} · ${cliente.premium ? "Plano Premium" : "Plano gratuito"}`}>
        Olá, {cliente.nome.split(" ")[0]}
      </Titulo>

      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <BotaoLink href="/cliente/prestadores" className="py-4">Buscar um serviço</BotaoLink>
        <BotaoLink href="/cliente/prestadores?categoria=guincho" variante="perigo" className="py-4">
          Emergência: guincho
        </BotaoLink>
        <BotaoLink href="/cliente/chamadas/nova" variante="secundario" className="py-4">Bati o carro (lataria)</BotaoLink>
        <BotaoLink href="/cliente/veiculos/novo" variante="secundario" className="py-4">Cadastrar veículo</BotaoLink>
      </div>

      <Subtitulo>Meus veículos</Subtitulo>
      {veiculos.length === 0 ? (
        <Vazio>Você ainda não cadastrou nenhum veículo.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {veiculos.map((v) => {
            const alertas = alertasDoVeiculo(v);
            return (
              <Cartao key={v.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/cliente/veiculos/${v.id}`} className="text-lg font-semibold text-blue-700 hover:underline">
                      {v.marca} {v.modelo}
                    </Link>
                    <p className="text-sm text-zinc-500">
                      {v.placa} · {v.ano} · {PORTES[v.porte]} · {v.km_atual.toLocaleString("pt-BR")} km
                    </p>
                    {!v.documento_conferido && (
                      <p className="text-xs text-amber-700">Ano e versão ainda não conferidos com o documento.</p>
                    )}
                  </div>
                  <Link href={`/cliente/veiculos/${v.id}`} className="text-sm text-blue-700 hover:underline">
                    Prontuário
                  </Link>
                </div>
                {alertas.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {alertas.map((a) => (
                      <li key={a.servico.id} className="flex items-center gap-2">
                        <Semaforo cor={a.semaforo} />
                        <span>{a.servico.nome}</span>
                        <span className="text-xs text-zinc-500">{a.motivo}</span>
                      </li>
                    ))}
                    <li className="text-xs text-zinc-400">Semáforo é referência do manual; a decisão técnica é da oficina.</li>
                  </ul>
                )}
              </Cartao>
            );
          })}
        </div>
      )}

      <div className="mt-8">
        <Subtitulo>Pedidos recentes</Subtitulo>
        {ordens.length === 0 ? (
          <Vazio>Nenhum pedido ainda. Busque um serviço para começar.</Vazio>
        ) : (
          <div className="space-y-2">
            {ordens.map((o) => (
              <Link
                key={o.id}
                href={`/cliente/os/${o.id}`}
                className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3 hover:bg-zinc-50"
              >
                <div>
                  <span className="font-medium">OS #{o.id}</span>{" "}
                  <span className="text-sm text-zinc-600">
                    {o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}
                  </span>
                  <div className="text-xs text-zinc-500">
                    {o.veiculo.marca} {o.veiculo.modelo} · {dataBr(o.data_agendada)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta>
                  <EtiquetaStatus status={o.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
