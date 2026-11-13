import Link from "next/link";
import { notFound } from "next/navigation";
import { enviarMensagemAnuncio, mudarStatusAnuncio, pedirLaudo } from "@/actions/cliente";
import { listarLaudosDoVeiculo, listarOSDoVeiculo, listarPrestadores, listarVeiculosDoCliente, obterAnuncio } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, dataHoraBr, moeda } from "@/lib/orcamento";
import { CLASSIFICACAO_LABEL } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function AnuncioPage(props: PageProps<"/cliente/anuncios/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const a = obterAnuncio(Number(id));
  if (!a) notFound();
  const sou = a.vendedor_id === s.id;
  const historico = listarOSDoVeiculo(a.veiculo_id).filter((o) => o.status === "concluida");
  const laudos = listarLaudosDoVeiculo(a.veiculo_id);
  const empresasVistoria = listarPrestadores(["vistoria"]);
  const oficinas = listarPrestadores(["oficina"]);
  const meusVeiculos = listarVeiculosDoCliente(s.id);
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`${a.veiculo.ano} · ${a.veiculo.km_atual.toLocaleString("pt-BR")} km · ${a.ehGaragem ? "Garagem (CNPJ)" : "Particular"} · ${a.vendedor.cidade}`}>
        <span className="flex flex-wrap items-center gap-2">
          {a.veiculo.marca} {a.veiculo.modelo}
          <Etiqueta cor={a.classificacao === "certificado" ? "green" : a.classificacao === "repasse" ? "amber" : "blue"}>{CLASSIFICACAO_LABEL[a.classificacao].nome}</Etiqueta>
          {a.status !== "ativo" && <Etiqueta>{a.status}</Etiqueta>}
        </span>
      </Titulo>
      {sp.criado && <Aviso tipo="sucesso">Anúncio publicado. Classificação automática: {CLASSIFICACAO_LABEL[a.classificacao].nome}.</Aviso>}
      {sp.laudo && <Aviso tipo="sucesso">Vistoria solicitada. A empresa parceira agenda e emite o laudo na hora; as partes recebem.</Aviso>}
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <div className="mb-3 flex h-40 items-center justify-center rounded-lg bg-superficie-2 text-7xl">🚘</div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-3xl font-bold text-texto">{moeda(a.preco)}</div>
              <div className="text-xs text-texto-suave">Faixa estimada pelo app: {moeda(a.faixaEstimada[0])} a {moeda(a.faixaEstimada[1])} (estimativa, não é avaliação oficial)</div>
            </div>
            <p className="mt-2 text-sm text-texto">{a.descricao}</p>
            <p className="mt-2 text-xs text-texto-suave">{CLASSIFICACAO_LABEL[a.classificacao].explicacao}</p>
            {a.classificacao === "bom_estado" && <p className="mt-1 text-xs text-amber-400">Informações declaradas pelo vendedor.</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {a.fotos_padrao === 1 && <Etiqueta cor="green">Fotos no padrão</Etiqueta>}
              {a.veiculo.certificado === 1 && <Etiqueta cor="green">Cautelar aprovada</Etiqueta>}
              <Etiqueta>{a.servicosNoApp} serviço(s) no app</Etiqueta>
            </div>
          </Cartao>

          {a.classificacao === "repasse" && (
            <Cartao>
              <Subtitulo>Defeitos declarados e custo estimado nos parceiros</Subtitulo>
              <ul className="divide-y divide-borda text-sm">
                {a.defeitosLista.map((d) => (
                  <li key={d.chave} className="flex justify-between py-1"><span>{d.nome}</span><span>{moeda(d.custo)}</span></li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-borda pt-2 text-sm font-semibold"><span>Total estimado dos reparos</span><span>{moeda(a.custoReparos)}</span></div>
              <div className="text-xs text-texto-suave">Carro + reparos: {moeda(a.preco + a.custoReparos)}. Estimativa para calcular a margem; a decisão técnica é das oficinas.</div>
            </Cartao>
          )}

          <Cartao>
            <Subtitulo>Histórico de serviços no app</Subtitulo>
            {historico.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum serviço registrado no app.</p>
            ) : (
              <ul className="divide-y divide-borda text-sm">
                {historico.map((o) => (
                  <li key={o.id} className="flex justify-between py-1">
                    <span>{o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}</span>
                    <span className="text-xs text-texto-suave">{dataBr(o.atualizado_em)}</span>
                  </li>
                ))}
              </ul>
            )}
            {laudos.length > 0 && (
              <div className="mt-3 text-sm">
                <span className="font-medium">Laudos:</span>{" "}
                {laudos.map((l) => (
                  <Etiqueta key={l.id} cor={l.resultado === "aprovado" ? "green" : l.resultado === "reprovado" ? "red" : "amber"}>
                    {l.tipo} · {l.resultado} · {dataBr(l.data)}
                  </Etiqueta>
                ))}
              </div>
            )}
          </Cartao>

          <Cartao>
            <Subtitulo>Chat com {sou ? "interessados" : "o vendedor"}</Subtitulo>
            <Aviso tipo="info">
              Aviso anti-golpe: nunca pague fora do app nem antes do cartório. No fechamento entre particulares, o comprador paga pelo app no cartório
              e os dois confirmam com foto do documento para liberar o valor.
            </Aviso>
            <ul className="mb-3 space-y-2 text-sm">
              {a.mensagens.length === 0 && <li className="text-texto-suave">Nenhuma mensagem ainda.</li>}
              {a.mensagens.map((m) => (
                <li key={m.id} className={`rounded-lg p-2 ${m.de_cliente_id === s.id ? "ml-8 bg-primaria/15" : "mr-8 bg-superficie-2"}`}>
                  <div className="text-xs text-texto-suave">{m.de_nome} · {dataHoraBr(m.data)}</div>
                  {m.texto && <div>{m.texto}</div>}
                  {m.proposta_valor > 0 && <div className="font-semibold text-primaria">Proposta: {moeda(m.proposta_valor)}</div>}
                </li>
              ))}
            </ul>
            {a.status === "ativo" && (
              <form action={enviarMensagemAnuncio} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="anuncio_id" value={a.id} />
                <div className="min-w-48 flex-1"><Campo rotulo="Mensagem"><input name="texto" className={classeInput} /></Campo></div>
                {!sou && <Campo rotulo="Proposta (R$)"><input name="proposta" type="number" step="100" className={classeInput} /></Campo>}
                <Botao>Enviar</Botao>
              </form>
            )}
            {a.ehGaragem && !sou && <p className="mt-2 text-xs text-texto-suave">Com garagem, a conversa começa no app e você pode seguir no WhatsApp: {a.vendedor.telefone}</p>}
          </Cartao>
        </div>

        <div className="space-y-6">
          {sou ? (
            <Cartao>
              <Subtitulo>Meu anúncio</Subtitulo>
              <form action={mudarStatusAnuncio} className="space-y-2">
                <input type="hidden" name="anuncio_id" value={a.id} />
                {a.status === "ativo" && <Botao name="status" value="pausado" variante="secundario" className="w-full">Pausar</Botao>}
                {a.status === "pausado" && <Botao name="status" value="ativo" className="w-full">Reativar</Botao>}
                {a.status !== "vendido" && <Botao name="status" value="vendido" variante="sucesso" className="w-full">Marcar como vendido</Botao>}
              </form>
              {a.classificacao !== "certificado" && !a.veiculo.certificado && empresasVistoria.length > 0 && (
                <form action={pedirLaudo} className="mt-4 space-y-2 border-t border-borda pt-3">
                  <input type="hidden" name="veiculo_id" value={a.veiculo_id} />
                  <input type="hidden" name="tipo" value="cautelar" />
                  <input type="hidden" name="voltar" value={`/cliente/anuncios/${a.id}`} />
                  <p className="text-sm">Suba para <span className="font-semibold">Certificado</span> com uma cautelar.</p>
                  <Campo rotulo="Empresa de vistoria">
                    <select name="prestador_id" className={classeInput}>
                      {empresasVistoria.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Data"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                  <Botao variante="secundario" className="w-full">Pedir cautelar</Botao>
                </form>
              )}
            </Cartao>
          ) : (
            <>
              <Cartao>
                <Subtitulo>Vistoria condicionada</Subtitulo>
                <p className="mb-2 text-xs text-texto-suave">
                  Direito do comprador. Os dois deixam o valor retido: aprovado, paga o comprador; reprovado, paga o vendedor. Se o vendedor recusar, o app mostra os riscos.
                </p>
                <form action={pedirLaudo} className="space-y-2">
                  <input type="hidden" name="veiculo_id" value={a.veiculo_id} />
                  <input type="hidden" name="tipo" value="condicionada" />
                  <input type="hidden" name="voltar" value={`/cliente/anuncios/${a.id}`} />
                  <Campo rotulo="Empresa de vistoria">
                    <select name="prestador_id" className={classeInput}>
                      {empresasVistoria.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Data"><input name="data_agendada" type="date" min={dataMin} required className={classeInput} /></Campo>
                  <Botao className="w-full">Pedir vistoria condicionada</Botao>
                </form>
              </Cartao>
              <Cartao>
                <Subtitulo>Avaliação na oficina de confiança</Subtitulo>
                <p className="text-xs text-texto-suave">
                  Você escolhe a oficina e pede que o vendedor leve o carro. Preço tabelado de 1 hora + scanner, pago por você; o app fica com 10%.
                </p>
                <ul className="mt-2 text-sm">
                  {oficinas.slice(0, 3).map((o) => (
                    <li key={o.id}><Link href={`/cliente/prestadores/${o.id}?servico=5`} className="text-primaria hover:underline">{o.nome}</Link> <span className="text-xs text-texto-suave">· {moeda(o.valor_hora * 1.1)}</span></li>
                  ))}
                </ul>
              </Cartao>
            </>
          )}

          <Cartao>
            <Subtitulo>Fechamento entre particulares</Subtitulo>
            <ol className="list-decimal space-y-1 pl-4 text-sm text-texto">
              <li>Visita agendada pelo app e negociação.</li>
              <li>Despachante (intenção de venda) e cartório.</li>
              <li>Nenhum dinheiro retido antes do cartório. Lá, o comprador paga pelo app antes de assinar.</li>
              <li>Os dois confirmam no app com foto do documento e o valor é liberado ao vendedor.</li>
              <li>O comprador recebe indicações de vistoria e troca de placa até a transferência.</li>
            </ol>
            <p className="mt-2 text-xs text-texto-suave">Financiamento pelo app com banco parceiro: regras de correspondente bancário a verificar.</p>
          </Cartao>
          {meusVeiculos.length === 0 && <p className="text-xs text-texto-suave">Cadastre seu veículo para anunciar.</p>}
        </div>
      </div>
    </>
  );
}
