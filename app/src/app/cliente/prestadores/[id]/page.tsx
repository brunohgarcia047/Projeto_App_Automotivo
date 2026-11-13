import { notFound } from "next/navigation";
import { alternarFavoritoAction, pedirLaudo, solicitarInsulfilm, solicitarServico } from "@/actions/cliente";
import {
  distanciaCliente,
  ehFavorito,
  especialidadesDe,
  estatisticasPrestador,
  estimarServico,
  listarAvaliacoesDoPrestador,
  listarCampanhasAtivas,
  listarServicos,
  listarVeiculosDoCliente,
  obterCliente,
  obterPrestador,
} from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, moeda } from "@/lib/orcamento";
import { AREAS_INSULFILM, PELICULAS, type AreaInsulfilm } from "@/lib/insulfilm";
import { CATEGORIAS, CATEGORIAS_FLUXO_OFICINA, LINHAS_PECA, LINHA_PADRAO, PORTES, TIPO_LAUDO_LABEL, type LinhaPeca, type TipoLaudo } from "@/lib/tipos";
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
  const distancia = distanciaCliente(cliente, prestador.lat, prestador.lng);
  const especialidades = especialidadesDe(prestador);
  const favorito = ehFavorito(s.id, prestador.id);
  const promos = listarCampanhasAtivas(cliente).filter((c) => c.prestador_id === prestador.id && c.tipo === "promocao");
  const servicoPre = typeof sp.servico === "string" ? Number(sp.servico) : undefined;
  const veiculoPre = typeof sp.veiculo === "string" ? Number(sp.veiculo) : undefined;
  const linha = (typeof sp.linha === "string" && sp.linha in LINHAS_PECA ? sp.linha : LINHA_PADRAO) as LinhaPeca;
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);
  const fazInsulfilm = prestador.categoria === "som_insulfilm" && especialidades.includes("Insulfilm");
  const ehLataria = prestador.categoria === "lataria";
  const ehVistoria = prestador.categoria === "vistoria";
  const ehDespachante = prestador.categoria === "despachante";
  const ehPosto = prestador.categoria === "posto";
  const fluxoOficina = CATEGORIAS_FLUXO_OFICINA.includes(prestador.categoria);
  const veiculoSelecionado = veiculos.find((v) => v.id === veiculoPre) ?? veiculos[0];

  return (
    <>
      <Titulo sub={`${CATEGORIAS[prestador.categoria]} · ${prestador.cidade} · ${distancia} km de você · ${prestador.telefone}`}>
        <span className="flex flex-wrap items-center gap-3">
          {prestador.nome}
          <form action={alternarFavoritoAction}>
            <input type="hidden" name="prestador_id" value={prestador.id} />
            <button className={`text-2xl ${favorito ? "text-primaria" : "text-texto-suave"}`} title={favorito ? "Remover dos favoritos" : "Favoritar"}>{favorito ? "★" : "☆"}</button>
          </form>
          {prestador.patrocinado === 1 && <Etiqueta cor="amber">Patrocinado</Etiqueta>}
          {stats.selos.map((sl) => <Etiqueta key={sl} cor="green">{sl}</Etiqueta>)}
          {prestador.agenda_aberta === 0 && <Etiqueta cor="red">Agenda fechada hoje</Etiqueta>}
        </span>
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.laudo && <Aviso tipo="sucesso">Vistoria solicitada. O laudo sai na hora e vai para o prontuário do veículo.</Aviso>}
      {favorito && <Aviso tipo="info">Prestador favorito: seus pedidos aqui pagam a taxa menor do app (cliente trazido pela oficina).</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <p className="text-texto">{prestador.descricao}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <Estrelas nota={stats.mediaAvaliacao} />
              <span className="text-texto-suave">{stats.totalAvaliacoes} avaliações</span>
              <span className="text-texto-suave">{stats.concluidos} serviços concluídos</span>
              {stats.atrasados > 0 && <span className="text-amber-400">{stats.atrasados} fora do prazo</span>}
              {prestador.valor_hora > 0 && <span className="font-medium">{moeda(prestador.valor_hora)}/hora</span>}
            </div>
            {stats.totalAvaliacoes > 0 && (
              <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
                {[["Atendimento", stats.medias.atendimento], ["Preço", stats.medias.preco], ["Prazo", stats.medias.prazo], ["Qualidade", stats.medias.qualidade]].map(([n, v]) => (
                  <div key={String(n)} className="rounded bg-superficie-2 p-1"><div className="text-texto-suave">{n}</div><div className="font-semibold text-primaria">{v}</div></div>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1">
              {especialidades.map((e) => <Etiqueta key={e}>{e}</Etiqueta>)}
            </div>
          </Cartao>

          {promos.length > 0 && (
            <Cartao className="border-primaria/40">
              <Subtitulo>Promoções deste prestador</Subtitulo>
              {promos.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-sm">
                  <span>{c.titulo} <span className="text-xs text-texto-suave">restam {c.restantes}</span></span>
                  <a href="/cliente/promocoes" className="font-semibold text-primaria">{moeda(c.preco_promocional)} · comprar</a>
                </div>
              ))}
            </Cartao>
          )}

          {prestador.categoria === "eletrica" && (
            <Aviso tipo="info">Instalação de acessório não homologado pode afetar a garantia de carro novo. A oficina registra fotos da fiação e dá garantia da instalação.</Aviso>
          )}
          {prestador.categoria === "ar_condicionado" && (
            <Aviso tipo="info">Serviços preventivos com lembrete: higienização a cada 6 meses, filtro de cabine a cada 15 mil km, carga de gás a cada 2 anos.</Aviso>
          )}
          {prestador.categoria === "pneus" && <Aviso tipo="info">Encaixe sem agendamento. OS fechada, sem venda casada. Medida sugerida pelo modelo do carro.</Aviso>}

          {servicos.length > 0 && !ehPosto && (
            <Cartao>
              <Subtitulo>{ehLataria ? "Pequenos reparos (preço tabelado)" : ehDespachante || ehVistoria ? "Tabela de preços" : "Serviços de catálogo (tempo padrão, diagnóstico incluso)"}</Subtitulo>
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-texto-suave">
                  <tr>
                    <th className="py-1">Serviço</th>
                    <th className="py-1">Tempo</th>
                    <th className="py-1 text-right">{ehDespachante || ehVistoria ? "Preço" : `Estimativa (${LINHAS_PECA[linha].nome.toLowerCase()})`}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borda">
                  {servicos.map((sv) => (
                    <tr key={sv.id} className={servicoPre === sv.id ? "bg-primaria/10" : ""}>
                      <td className="py-2">
                        <div>{sv.nome}</div>
                        <div className="text-xs text-texto-suave">{sv.descricao_padrao}</div>
                      </td>
                      <td className="py-2">{sv.tempo_padrao_h} h</td>
                      <td className="py-2 text-right">{moeda(estimarServico(sv, linha, prestador.valor_hora, "app"))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-texto-suave">
                {ehDespachante || ehVistoria ? "Preço fixo mais a taxa do app." : "Estimativa com peças da autopeça parceira na linha escolhida, margem da oficina e taxa do app. O valor final é confirmado pelo mecânico."}
              </p>
            </Cartao>
          )}

          {ehLataria && (
            <Cartao>
              <Subtitulo>Médio e grande reparo</Subtitulo>
              <ul className="space-y-2 text-sm text-texto">
                <li><span className="font-medium">Médio reparo:</span> abra um <a href="/cliente/chamadas/nova" className="text-primaria underline">leilão reverso</a> com fotos e vídeo guiados.</li>
                <li><span className="font-medium">Grande reparo:</span> agende uma avaliação presencial gratuita ao lado (tipo “Avaliação presencial”).</li>
              </ul>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Avaliações</Subtitulo>
            {avaliacoes.length === 0 ? (
              <p className="text-sm text-texto-suave">Ainda sem avaliações.</p>
            ) : (
              <ul className="divide-y divide-borda text-sm">
                {avaliacoes.map((a) => (
                  <li key={a.id} className="py-2">
                    <div className="flex justify-between">
                      <Estrelas nota={a.nota} />
                      <span className="text-xs text-texto-suave">{a.cliente_nome} · {dataBr(a.data)}</span>
                    </div>
                    {a.comentario && <p className="text-texto">{a.comentario}</p>}
                    {a.resposta_prestador && <p className="mt-1 rounded bg-superficie-2 p-2 text-xs text-texto-suave">Resposta do prestador: {a.resposta_prestador}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>

        <div className="space-y-6">
          {ehPosto && (
            <Cartao>
              <Subtitulo>Posto</Subtitulo>
              <p className="text-sm text-texto-suave">Veja preços e distância em <a href="/cliente/postos" className="text-primaria underline">Postos</a>. Postos não têm agendamento.</p>
            </Cartao>
          )}

          {ehVistoria && veiculos.length > 0 && (
            <Cartao>
              <Subtitulo>Pedir vistoria</Subtitulo>
              <form action={pedirLaudo} className="space-y-3">
                <input type="hidden" name="prestador_id" value={prestador.id} />
                <Campo rotulo="Veículo">
                  <select name="veiculo_id" className={classeInput} defaultValue={veiculoPre}>
                    {veiculos.map((v) => <option key={v.id} value={v.id}>{v.marca} {v.modelo} ({v.placa})</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Tipo">
                  <select name="tipo" className={classeInput}>
                    {(Object.keys(TIPO_LAUDO_LABEL) as TipoLaudo[]).map((t) => <option key={t} value={t}>{TIPO_LAUDO_LABEL[t]}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Data"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                <Botao className="w-full">Agendar vistoria</Botao>
                <p className="text-xs text-texto-suave">Checklist guiado com fotos obrigatórias, laudo na hora enviado às partes. Cautelar aprovada dá o selo Certificado.</p>
              </form>
            </Cartao>
          )}

          {!ehPosto && !ehVistoria && (
            <Cartao>
              <Subtitulo>{ehDespachante ? "Contratar serviço" : "Agendar serviço"}</Subtitulo>
              {veiculos.length === 0 ? (
                <p className="text-sm text-texto-suave">Cadastre um veículo antes de solicitar.</p>
              ) : (
                <form action={solicitarServico} className="space-y-3">
                  <input type="hidden" name="prestador_id" value={prestador.id} />
                  <Campo rotulo="Veículo">
                    <select name="veiculo_id" className={classeInput} defaultValue={veiculoPre}>
                      {veiculos.map((v) => <option key={v.id} value={v.id}>{v.marca} {v.modelo} ({v.placa})</option>)}
                    </select>
                  </Campo>
                  {fluxoOficina || prestador.categoria === "lavacao" || prestador.categoria === "guincho" ? (
                    <Campo rotulo="Tipo de atendimento">
                      <select name="tipo" className={classeInput} defaultValue="preventiva">
                        <option value="preventiva">Serviço de catálogo (preço calculado)</option>
                        <option value="corretiva">Corretivo (tem um problema, precisa diagnosticar)</option>
                        {ehLataria && <option value="avaliacao_presencial">Avaliação presencial gratuita (grande reparo)</option>}
                      </select>
                    </Campo>
                  ) : (
                    <input type="hidden" name="tipo" value="preventiva" />
                  )}
                  {servicos.length > 0 && (
                    <Campo rotulo="Serviço">
                      <select name="servico_id" className={classeInput} defaultValue={servicoPre}>
                        {servicos.map((sv) => <option key={sv.id} value={sv.id}>{sv.nome} ({sv.tempo_padrao_h} h)</option>)}
                      </select>
                    </Campo>
                  )}
                  {fluxoOficina && (
                    <Campo rotulo="Linha das peças" ajuda="Você pode trocar a linha dentro da OS antes da aprovação.">
                      <SeletorLinha valor={linha} />
                    </Campo>
                  )}
                  <Campo rotulo="Data desejada"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                  <Campo rotulo="Descreva o que está acontecendo"><textarea name="descricao" rows={3} className={classeInput} placeholder="Ex.: barulho ao frear" /></Campo>
                  {!favorito && (
                    <Campo rotulo="Como chegou até aqui?" ajuda="Simula o QR code / link de WhatsApp da oficina (taxa menor).">
                      <select name="origem" className={classeInput}>
                        <option value="app">Pelo app</option>
                        <option value="qr">QR code ou link da oficina</option>
                      </select>
                    </Campo>
                  )}
                  <Botao className="w-full">Agendar</Botao>
                  <p className="text-xs text-texto-suave">Nenhum pagamento é feito agora. O valor só é retido quando o mecânico confirma e o carro entra. Até lá você cancela sem custo.</p>
                </form>
              )}
            </Cartao>
          )}

          {fazInsulfilm && veiculoSelecionado && (
            <Cartao>
              <Subtitulo>Insulfilm: calcular pelo meu carro</Subtitulo>
              <p className="mb-2 text-xs text-texto-suave">Porte {PORTES[veiculoSelecionado.porte]}: área + película + mão de obra. Vidro curvo de esportivo fica sob consulta.</p>
              <form action={solicitarInsulfilm} className="space-y-3">
                <input type="hidden" name="prestador_id" value={prestador.id} />
                <Campo rotulo="Veículo">
                  <select name="veiculo_id" className={classeInput} defaultValue={veiculoSelecionado.id}>
                    {veiculos.map((v) => <option key={v.id} value={v.id}>{v.marca} {v.modelo} · {PORTES[v.porte]}</option>)}
                  </select>
                </Campo>
                <div className="space-y-1">
                  {(Object.keys(AREAS_INSULFILM) as AreaInsulfilm[]).map((a) => (
                    <label key={a} className="flex items-start gap-2 text-sm">
                      <input type="checkbox" name={`area_${a}`} defaultChecked={a === "laterais" || a === "traseiro"} className="mt-1 h-4 w-4" />
                      <span>{AREAS_INSULFILM[a].nome}<span className="block text-xs text-texto-suave">{AREAS_INSULFILM[a].aviso}</span></span>
                    </label>
                  ))}
                </div>
                <Campo rotulo="Película">
                  <select name="pelicula" className={classeInput} defaultValue="g70">
                    {PELICULAS.map((p) => <option key={p.id} value={p.id}>{p.nome} · {moeda(p.precoM2)}/m² · garantia {p.garantiaMeses} meses</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Data desejada"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                <Botao className="w-full" variante="sucesso">Calcular e solicitar</Botao>
              </form>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}
