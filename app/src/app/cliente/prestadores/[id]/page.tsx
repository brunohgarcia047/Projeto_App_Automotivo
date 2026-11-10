import { notFound } from "next/navigation";
import { solicitarServico } from "@/actions/cliente";
import {
  estatisticasPrestador,
  listarAvaliacoesDoPrestador,
  listarServicos,
  listarVeiculosDoCliente,
  obterCliente,
  obterPrestador,
} from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { distanciaKm } from "@/lib/geo";
import { dataBr, moeda } from "@/lib/orcamento";
import { CATEGORIAS } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Estrelas, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function PrestadorPage(props: PageProps<"/cliente/prestadores/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const prestador = obterPrestador(Number(id));
  if (!prestador) notFound();
  const cliente = obterCliente(s.id)!;
  const stats = estatisticasPrestador(prestador.id);
  const avaliacoes = listarAvaliacoesDoPrestador(prestador.id);
  const servicos = listarServicos(prestador.categoria);
  const veiculos = listarVeiculosDoCliente(s.id);
  const distancia = Math.round(distanciaKm(cliente.lat, cliente.lng, prestador.lat, prestador.lng) * 10) / 10;
  const especialidades = JSON.parse(prestador.especialidades) as string[];
  const servicoPre = typeof sp.servico === "string" ? Number(sp.servico) : undefined;
  const veiculoPre = typeof sp.veiculo === "string" ? Number(sp.veiculo) : undefined;
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`${CATEGORIAS[prestador.categoria]} · ${prestador.cidade} · ${distancia} km de você`}>
        <span className="flex items-center gap-3">
          {prestador.nome}
          {prestador.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
          {prestador.novo === 1 && <Etiqueta cor="green">Novo no app</Etiqueta>}
        </span>
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <p className="text-zinc-700">{prestador.descricao}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <Estrelas nota={stats.mediaAvaliacao} />
              <span className="text-zinc-500">{stats.totalAvaliacoes} avaliações</span>
              <span className="text-zinc-500">{stats.concluidos} serviços concluídos</span>
              {prestador.valor_hora > 0 && <span className="font-medium">{moeda(prestador.valor_hora)}/hora</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {especialidades.map((e) => (
                <Etiqueta key={e}>{e}</Etiqueta>
              ))}
            </div>
          </Cartao>

          <Cartao>
            <Subtitulo>Serviços com tempo padrão</Subtitulo>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-zinc-500">
                <tr>
                  <th className="py-1">Serviço</th>
                  <th className="py-1">Tempo padrão</th>
                  <th className="py-1 text-right">Mão de obra estimada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {servicos.map((sv) => (
                  <tr key={sv.id}>
                    <td className="py-2">
                      <div>{sv.nome}</div>
                      <div className="text-xs text-zinc-500">{sv.descricao_padrao}</div>
                    </td>
                    <td className="py-2">{sv.tempo_padrao_h} h</td>
                    <td className="py-2 text-right">{moeda(sv.tempo_padrao_h * prestador.valor_hora)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-zinc-500">
              Peças, margem da oficina e taxa do app entram no orçamento final.
            </p>
          </Cartao>

          <Cartao>
            <Subtitulo>Avaliações</Subtitulo>
            {avaliacoes.length === 0 ? (
              <p className="text-sm text-zinc-500">Ainda sem avaliações.</p>
            ) : (
              <ul className="divide-y divide-zinc-100 text-sm">
                {avaliacoes.map((a) => (
                  <li key={a.id} className="py-2">
                    <div className="flex justify-between">
                      <Estrelas nota={a.nota} />
                      <span className="text-xs text-zinc-500">{a.cliente_nome} · {dataBr(a.data)}</span>
                    </div>
                    {a.comentario && <p className="text-zinc-700">{a.comentario}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>

        <Cartao>
          <Subtitulo>Solicitar serviço</Subtitulo>
          {veiculos.length === 0 ? (
            <p className="text-sm text-zinc-500">Cadastre um veículo antes de solicitar.</p>
          ) : (
            <form action={solicitarServico} className="space-y-3">
              <input type="hidden" name="prestador_id" value={prestador.id} />
              <Campo rotulo="Veículo">
                <select name="veiculo_id" className={classeInput} defaultValue={veiculoPre}>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.marca} {v.modelo} ({v.placa})
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Tipo de atendimento">
                <select name="tipo" className={classeInput} defaultValue={servicoPre ? "preventiva" : "preventiva"}>
                  <option value="preventiva">Preventiva (serviço tabelado)</option>
                  <option value="corretiva">Corretiva (tem um problema, precisa diagnosticar)</option>
                </select>
              </Campo>
              <Campo rotulo="Serviço (se preventiva)">
                <select name="servico_id" className={classeInput} defaultValue={servicoPre}>
                  {servicos.map((sv) => (
                    <option key={sv.id} value={sv.id}>
                      {sv.nome} ({sv.tempo_padrao_h} h)
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Data desejada">
                <input name="data_agendada" type="date" min={dataMin} required className={classeInput} />
              </Campo>
              <Campo rotulo="Descreva o que está acontecendo">
                <textarea name="descricao" rows={3} className={classeInput} placeholder="Ex.: barulho ao frear" />
              </Campo>
              <Campo rotulo="Como chegou até aqui?" ajuda="Simula a indicação por QR code da oficina (taxa 5%).">
                <select name="origem" className={classeInput}>
                  <option value="app">Pelo app (taxa 10%)</option>
                  <option value="qr">QR code da oficina (taxa 5%)</option>
                </select>
              </Campo>
              <Botao className="w-full">Enviar solicitação</Botao>
            </form>
          )}
        </Cartao>
      </div>
    </>
  );
}
