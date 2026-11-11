import { notFound } from "next/navigation";
import { solicitarInsulfilm, solicitarServico } from "@/actions/cliente";
import {
  especialidadesDe,
  estatisticasPrestador,
  estimarServico,
  listarAvaliacoesDoPrestador,
  listarServicos,
  listarVeiculosDoCliente,
  obterCliente,
  obterPrestador,
} from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { distanciaKm } from "@/lib/geo";
import { dataBr, moeda } from "@/lib/orcamento";
import { AREAS_INSULFILM, PELICULAS, type AreaInsulfilm } from "@/lib/insulfilm";
import { CATEGORIAS, LINHAS_PECA, LINHA_PADRAO, PORTES, type LinhaPeca } from "@/lib/tipos";
import { SeletorLinha } from "@/components/SeletorLinha";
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
  const especialidades = especialidadesDe(prestador);
  const servicoPre = typeof sp.servico === "string" ? Number(sp.servico) : undefined;
  const veiculoPre = typeof sp.veiculo === "string" ? Number(sp.veiculo) : undefined;
  const linha = (typeof sp.linha === "string" && sp.linha in LINHAS_PECA ? sp.linha : LINHA_PADRAO) as LinhaPeca;
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);
  const fazInsulfilm = prestador.categoria === "som_insulfilm" && especialidades.includes("Insulfilm");
  const ehLataria = prestador.categoria === "lataria";
  const ehEletrica = prestador.categoria === "eletrica";
  const veiculoSelecionado = veiculos.find((v) => v.id === veiculoPre) ?? veiculos[0];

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
              {stats.atrasados > 0 && <span className="text-amber-700">{stats.atrasados} entregue(s) fora do prazo</span>}
              {prestador.valor_hora > 0 && <span className="font-medium">{moeda(prestador.valor_hora)}/hora</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {especialidades.map((e) => (
                <Etiqueta key={e}>{e}</Etiqueta>
              ))}
            </div>
          </Cartao>

          {ehEletrica && (
            <Aviso tipo="info">
              Instalação de acessório não homologado pode afetar a garantia de carro novo. A oficina registra fotos da
              fiação e dá garantia da instalação; isso fica no histórico do veículo.
            </Aviso>
          )}

          {servicos.length > 0 && (
            <Cartao>
              <Subtitulo>{ehLataria ? "Pequenos reparos (preço tabelado)" : "Serviços de catálogo (tempo padrão)"}</Subtitulo>
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-zinc-500">
                  <tr>
                    <th className="py-1">Serviço</th>
                    <th className="py-1">Tempo</th>
                    <th className="py-1 text-right">Estimativa ({LINHAS_PECA[linha].nome.toLowerCase()})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {servicos.map((sv) => (
                    <tr key={sv.id} className={servicoPre === sv.id ? "bg-blue-50" : ""}>
                      <td className="py-2">
                        <div>{sv.nome}</div>
                        <div className="text-xs text-zinc-500">{sv.descricao_padrao}</div>
                      </td>
                      <td className="py-2">{sv.tempo_padrao_h} h</td>
                      <td className="py-2 text-right">{moeda(estimarServico(sv, linha, prestador.valor_hora, "app"))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-zinc-500">
                Estimativa com peças da autopeça parceira na linha escolhida, margem da oficina e taxa do app. O valor
                final é confirmado pelo mecânico.
              </p>
            </Cartao>
          )}

          {ehLataria && (
            <Cartao>
              <Subtitulo>Médio e grande reparo</Subtitulo>
              <ul className="space-y-2 text-sm text-zinc-700">
                <li>
                  <span className="font-medium">Médio reparo (batida leve, para-choque, lanterna):</span> abra um{" "}
                  <a href="/cliente/chamadas/nova" className="text-blue-700 underline">leilão reverso</a>. As latoarias
                  próximas respondem com faixa de valor e teto.
                </li>
                <li>
                  <span className="font-medium">Grande reparo (capotamento, dano estrutural):</span> agende uma avaliação
                  presencial gratuita no formulário ao lado (tipo “Avaliação presencial”). O guincho pode ser pedido junto.
                  Em dano estrutural o app recomenda laudo técnico.
                </li>
                <li className="text-xs text-zinc-500">
                  Pagamento fica retido desde a entrada e é liberado só no final. Aumento sobre o valor inicial só com
                  justificativa e prova.
                </li>
              </ul>
            </Cartao>
          )}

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

        <div className="space-y-6">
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
                  <select name="tipo" className={classeInput} defaultValue="preventiva">
                    <option value="preventiva">Serviço de catálogo (preço calculado)</option>
                    <option value="corretiva">Corretivo (tem um problema, precisa diagnosticar)</option>
                    {ehLataria && <option value="avaliacao_presencial">Avaliação presencial gratuita (grande reparo)</option>}
                  </select>
                </Campo>
                {servicos.length > 0 && (
                  <Campo rotulo="Serviço (se catálogo)">
                    <select name="servico_id" className={classeInput} defaultValue={servicoPre}>
                      {servicos.map((sv) => (
                        <option key={sv.id} value={sv.id}>
                          {sv.nome} ({sv.tempo_padrao_h} h)
                        </option>
                      ))}
                    </select>
                  </Campo>
                )}
                <Campo rotulo="Linha das peças" ajuda="Você pode trocar a linha dentro da OS antes da aprovação.">
                  <SeletorLinha valor={linha} />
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
                <p className="text-xs text-zinc-500">
                  Nenhum pagamento é feito agora. O valor só é retido quando o mecânico confirma e o carro entra na
                  oficina. Até lá você cancela sem custo.
                </p>
              </form>
            )}
          </Cartao>

          {fazInsulfilm && veiculoSelecionado && (
            <Cartao>
              <Subtitulo>Insulfilm: calcular pelo meu carro</Subtitulo>
              <p className="mb-2 text-xs text-zinc-500">
                O app enquadra o veículo pelo porte ({PORTES[veiculoSelecionado.porte]}) e calcula área + película + mão de obra.
                Vidro curvo de esportivo fica sob consulta.
              </p>
              <form action={solicitarInsulfilm} className="space-y-3">
                <input type="hidden" name="prestador_id" value={prestador.id} />
                <Campo rotulo="Veículo">
                  <select name="veiculo_id" className={classeInput} defaultValue={veiculoSelecionado.id}>
                    {veiculos.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.marca} {v.modelo} · {PORTES[v.porte]}
                      </option>
                    ))}
                  </select>
                </Campo>
                <div className="space-y-1">
                  {(Object.keys(AREAS_INSULFILM) as AreaInsulfilm[]).map((a) => (
                    <label key={a} className="flex items-start gap-2 text-sm">
                      <input type="checkbox" name={`area_${a}`} defaultChecked={a === "laterais" || a === "traseiro"} className="mt-1 h-4 w-4" />
                      <span>
                        {AREAS_INSULFILM[a].nome}
                        <span className="block text-xs text-zinc-500">{AREAS_INSULFILM[a].aviso}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <Campo rotulo="Película">
                  <select name="pelicula" className={classeInput} defaultValue="g70">
                    {PELICULAS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} · {moeda(p.precoM2)}/m² · garantia {p.garantiaMeses} meses
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo rotulo="Data desejada">
                  <input name="data_agendada" type="date" min={dataMin} required className={classeInput} />
                </Campo>
                <Botao className="w-full" variante="sucesso">Calcular e solicitar</Botao>
                <p className="text-xs text-zinc-500">
                  O app avisa quando a película escolhida fica abaixo da transparência permitida por lei no vidro.
                </p>
              </form>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}
