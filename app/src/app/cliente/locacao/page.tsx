import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { proprietarioDoCliente } from "@/lib/acesso";
import {
  autorizarOfertasAction,
  confirmarPlacaAction,
  enviarComprovanteAction,
  excluirContaAction,
  kmSemanalAction,
  pagarMauUsoAction,
  posicaoVistoriaCliente,
  relatarProblemaAction,
  solicitarLocacaoAction,
  vistoriaMensalAction,
} from "@/actions/locacao";
import { listarContestacoes, listarParceiros, listarTarefasDoVeiculo, listarVinculos, obterFrotista, obterVeiculoFrota, parRetiradaDevolucao } from "@/lib/frota";
import {
  aceitaOfertas,
  alertaOleo,
  carrosParaAlugar,
  contratoAtivoDoCliente,
  listarLocadoras,
  listarPagamentosDoCliente,
  listarSolicitacoesDoCliente,
  obrigacoesDoVeiculo,
  resumoLimiteKm,
  veiculosOcupadosCliente,
} from "@/lib/frota-locacao";
import { obterCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, moeda } from "@/lib/orcamento";
import { STATUS_PAGAMENTO_LABEL, STATUS_VEICULO_LABEL } from "@/lib/frota-tipos";
import { ChecklistFrota, ParVistoriasFrota } from "@/components/VistoriaFrota";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function LocacaoClientePage(props: PageProps<"/cliente/locacao">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id);
  if (!cliente) notFound();
  // Dono de carro da locadora só consulta os carros dele e o faturamento: não aluga carro.
  if (proprietarioDoCliente(s.id)) redirect("/cliente/locadora");
  const sp = await props.searchParams;
  const contrato = contratoAtivoDoCliente(s.id);
  const solicitacoes = listarSolicitacoesDoCliente(s.id);
  const locadoras = listarLocadoras();
  const msgs: [string, string][] = [
    ["enviada", "Solicitação enviada. A locadora vai aprovar ou recusar."],
    ["carro", "Placa confirmada! Os dados do carro foram puxados para a sua conta."],
    ["comprovante", "Comprovante enviado. A locadora vai conferir."],
    ["km", "Km registrado."],
    ["vistoria", "Vistoria mensal registrada."],
    ["posicao", "Sua posição sobre a vistoria foi registrada."],
    ["relato", "Problema relatado. A oficina e a locadora foram avisadas."],
    ["pago", "Pagamento registrado."],
    ["ofertas", "Preferência de ofertas salva."],
    ["convite", "Conta criada pelo convite da locadora. Digite a placa para liberar o carro."],
  ];

  // ---------- Sem contrato: alugar um veículo ----------
  if (!contrato) {
    const liberada = solicitacoes.find((x) => x.status === "aprovada" && x.veiculo);
    return (
      <>
        <Titulo sub="Alugar um veículo de uma locadora parceira. A placa só é aceita se bater com o carro liberado para o seu CPF.">Alugar um veículo</Titulo>
        {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
        {msgs.map(([k, m]) => sp[k] ? <Aviso key={k} tipo="sucesso">{m}</Aviso> : null)}
        {sp.ofertas === undefined && solicitacoes.length === 0 && aceitaOfertas(s.id) === false && null}

        {liberada && (
          <Cartao className="mb-6 border-emerald-500/50">
            <Subtitulo>Carro liberado para você</Subtitulo>
            <p className="mb-2 text-sm">A locadora liberou um carro para o seu CPF. Digite a placa para o app puxar os dados. O vínculo só abre depois que a locadora anexar o contrato (PDF).</p>
            <form action={confirmarPlacaAction} className="flex items-end gap-2">
              <div className="flex-1"><Campo rotulo="Placa do carro"><input name="placa" required className={classeInput} placeholder="Digite a placa" /></Campo></div>
              <Botao variante="sucesso">Confirmar placa</Botao>
            </form>
          </Cartao>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {locadoras.map((l) => {
            const carros = carrosParaAlugar(l.id);
            return (
              <Cartao key={l.id}>
                <Subtitulo>{l.nome}</Subtitulo>
                <p className="mb-2 text-xs text-texto-suave">{l.cidade} · limite de {l.limite_km_mensal.toLocaleString("pt-BR")} km por mês · contrato em papel</p>
                <form action={solicitarLocacaoAction} className="space-y-3 rounded-lg border border-borda p-3">
                  <input type="hidden" name="frotista_id" value={l.id} />
                  <input type="hidden" name="tipo" value="ja_cliente" />
                  <div className="text-sm font-semibold">Já sou cliente da locadora</div>
                  <Campo rotulo="Placa ou código do carro"><input name="placa_codigo" className={classeInput} placeholder="PLK2B22 ou VTR-0002" /></Campo>
                  <Botao variante="secundario" className="w-full">Pedir confirmação à locadora</Botao>
                </form>
                <form action={solicitarLocacaoAction} className="mt-3 space-y-2 rounded-lg border border-borda p-3">
                  <input type="hidden" name="frotista_id" value={l.id} />
                  <input type="hidden" name="tipo" value="novo" />
                  <div className="text-sm font-semibold">Sou cliente novo: escolha o carro</div>
                  <div className="space-y-1">
                    {carros.map((c, i) => (
                      <label key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-borda p-2 text-sm has-[:checked]:border-primaria has-[:checked]:bg-primaria/10">
                        <span className="flex items-center gap-2"><input type="radio" name="veiculo_id" value={c.id} defaultChecked={i === 0} />{c.marca} {c.modelo} {c.ano}</span>
                        <span className="font-semibold text-primaria">{moeda(c.valor_semanal)}/semana</span>
                      </label>
                    ))}
                    {carros.length === 0 && <p className="text-xs text-texto-suave">Nenhum carro disponível agora.</p>}
                  </div>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="cnh" className="h-4 w-4" /> Enviei a CNH</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="residencia" className="h-4 w-4" /> Enviei o comprovante de residência</label>
                  <Botao className="w-full">Enviar documentos e pedir aprovação</Botao>
                </form>
              </Cartao>
            );
          })}
        </div>

        {solicitacoes.length > 0 && (
          <Cartao className="mt-6">
            <Subtitulo>Minhas solicitações</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {solicitacoes.map((x) => (
                <li key={x.id} className="flex items-center justify-between py-2">
                  <span>{x.frotista.nome} · {x.veiculo ? `${x.veiculo.marca} ${x.veiculo.modelo}` : "carro a definir"} <span className="text-xs text-texto-suave">{dataBr(x.criado_em)}</span>{x.motivo && <span className="block text-xs text-red-400">Motivo: {x.motivo}</span>}</span>
                  <Etiqueta cor={x.status === "aprovada" ? "green" : x.status === "pendente" ? "amber" : "red"}>{x.status}</Etiqueta>
                </li>
              ))}
            </ul>
          </Cartao>
        )}

        <Cartao className="mt-6">
          <Subtitulo>Fim de contrato e seus dados</Subtitulo>
          <p className="mb-2 text-sm text-texto-suave">Sua conta continua. Você pode <Link href="/cliente/veiculos/novo" className="text-primaria underline">cadastrar um carro próprio</Link>, alugar de novo ou <Link href="/cliente/anuncios" className="text-primaria underline">ver carros à venda</Link>.</p>
          <form action={autorizarOfertasAction} className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="ofertas" defaultChecked={aceitaOfertas(s.id)} className="h-4 w-4" /> Autorizo receber ofertas de aluguel e de carros à venda</label>
            <Botao variante="secundario">Salvar</Botao>
          </form>
          <form action={excluirContaAction} className="mt-3"><button className="text-xs text-red-400 underline">Excluir minha conta (LGPD)</button></form>
        </Cartao>
      </>
    );
  }

  // ---------- Com contrato ativo ----------
  const frota = obterFrotista(contrato.frotista_id)!;
  const v = obterVeiculoFrota(contrato.veiculo_id)!;
  const pagamentos = listarPagamentosDoCliente(s.id);
  const limite = resumoLimiteKm(v.id, frota);
  const oleo = alertaOleo(v, frota);
  const ob = obrigacoesDoVeiculo(v.id);
  const vinculos = listarVinculos(v.id).filter((x) => x.pessoa_tipo === "cliente" && x.pessoa_id === s.id);
  const atual = vinculos.find((x) => !x.fim && x.tipo === "continuo");
  const ultimo = vinculos.find((x) => x.tipo === "continuo");
  const par = ultimo ? parRetiradaDevolucao(ultimo.id) : {};
  const naConta = veiculosOcupadosCliente(s.id).some((x) => x.veiculo_frota_id === v.id);
  const contest = par.devolucao ? listarContestacoes(par.devolucao.id) : [];
  const tarefas = listarTarefasDoVeiculo(v.id).filter((t) => t.origem === "relato" && t.status !== "concluida");
  const oficinas = listarParceiros(frota.id).filter((p) => p.prestador && p.prestador.categoria === "oficina");
  const lembretes = pagamentos.filter((p) => p.vencePerto || p.atrasado);

  return (
    <>
      <Titulo sub={`${frota.nome} · contrato #${contrato.id} · ${moeda(contrato.valor_semanal)}/semana`}>
        <span className="flex flex-wrap items-center gap-3">{v.marca} {v.modelo} · {v.placa} <Etiqueta cor="green">alugado</Etiqueta> <Etiqueta>{STATUS_VEICULO_LABEL[v.status]}</Etiqueta></span>
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {msgs.map(([k, m]) => sp[k] ? <Aviso key={k} tipo="sucesso">{m}</Aviso> : null)}
      {atual && !naConta && (
        <Cartao className="mb-6 border-emerald-500/50">
          <Subtitulo>Contrato anexado: confirme a placa</Subtitulo>
          <p className="mb-2 text-sm">A locadora anexou o contrato. Digite a placa para o app puxar os dados do carro para a sua conta. Só vale se bater com o carro liberado para o seu CPF.</p>
          <form action={confirmarPlacaAction} className="flex items-end gap-2">
            <div className="flex-1"><Campo rotulo="Placa do carro"><input name="placa" required className={classeInput} placeholder="Digite a placa" /></Campo></div>
            <Botao variante="sucesso">Confirmar placa</Botao>
          </form>
        </Cartao>
      )}
      {!atual && <Aviso tipo="info">Carro devolvido. O contrato continua: a locadora fará a troca de veículo ou o encerramento. Veja abaixo as vistorias e conteste, se for o caso.</Aviso>}
      {lembretes.length > 0 && <Aviso tipo="erro">Lembrete de pagamento: {lembretes.map((p) => `${moeda(p.valor)} (${p.atrasado ? "em atraso" : "vence " + dataBr(p.vencimento)})`).join("; ")}. Sem pagamento o carro pode ser bloqueado pela locadora.</Aviso>}
      {oleo.motorista && <Aviso tipo="info">Troca de óleo: {oleo.excesso > 0 ? `você passou ${oleo.excesso} km do prazo` : `faltam ${oleo.faltam} km`}. Agende numa oficina agora{oleo.administrativo ? "; a administração da locadora já foi avisada" : ""}.</Aviso>}
      {limite.nivel > 0 && <Aviso tipo={limite.nivel === 3 ? "erro" : "info"}>Limite de km do mês: você rodou {limite.kmMes.toLocaleString("pt-BR")} km de {limite.limite.toLocaleString("pt-BR")}. {limite.nivel === 3 ? `Excedente: ${limite.excedente.toLocaleString("pt-BR")} km, custo de ${moeda(limite.custoExcedente)} (${moeda(frota.custo_km_excedente)}/km).` : `Faltam ${limite.falta.toLocaleString("pt-BR")} km (~${limite.diasParaLimite ?? "?"} dias no ritmo atual). Previsão do mês: ${limite.previsaoMes.toLocaleString("pt-BR")} km.`}</Aviso>}
      {(ob.lembreteKm || ob.lembreteVistoria) && <Aviso tipo="info">{ob.lembreteKm ? "Falta registrar o km da semana. " : ""}{ob.lembreteVistoria ? "Falta fazer a vistoria mensal." : ""} A locadora é avisada se passar de alguns dias; não há penalidade automática.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <Subtitulo>Pagamento semanal (Pix fora do app)</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {pagamentos.slice(0, 6).map((p) => (
                <li key={p.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{dataBr(p.vencimento)} · {moeda(p.valor)}</span>
                    <Etiqueta cor={p.status === "verde" ? "green" : p.status === "amarelo" ? "amber" : "red"}>{STATUS_PAGAMENTO_LABEL[p.status]}</Etiqueta>
                  </div>
                  {p.motivo_recusa && <div className="text-xs text-red-400">Comprovante recusado: {p.motivo_recusa}</div>}
                  {p.status !== "verde" && p.status !== "amarelo" && (
                    <form action={enviarComprovanteAction} className="mt-2 flex items-end gap-2">
                      <input type="hidden" name="pagamento_id" value={p.id} />
                      <div className="flex-1"><Campo rotulo="Comprovante do Pix (arquivo)"><input name="comprovante" className={classeInput} placeholder="comprovante.png" /></Campo></div>
                      <Botao variante="secundario">Enviar</Botao>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Cartao>

          <Cartao>
            <Subtitulo>Vistorias: retirada e devolução</Subtitulo>
            <ParVistoriasFrota retirada={par.retirada} devolucao={par.devolucao} contestacoes={contest} />
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[par.retirada, par.devolucao].filter(Boolean).map((x) => (
                <form key={x!.id} action={posicaoVistoriaCliente} className="space-y-1 rounded-lg border border-borda p-2 text-xs">
                  <input type="hidden" name="vistoria_id" value={x!.id} />
                  <div className="font-semibold">{x!.tipo === "retirada" ? "Confirmo que vi a vistoria de retirada" : "Minha posição sobre a devolução"}</div>
                  {x!.tipo === "devolucao" && <><input name="ponto" className={classeInput} placeholder="Ponto contestado" /><input name="justificativa" className={classeInput} placeholder="Justificativa" /><label className="flex items-center gap-1"><input type="checkbox" name="foto" className="h-3 w-3" /> com foto</label></>}
                  <div className="flex gap-2"><Botao name="posicao" value="concordar" variante="sucesso">Concordo</Botao>{x!.tipo === "devolucao" && <Botao name="posicao" value="contestar" variante="secundario">Contestar</Botao>}</div>
                </form>
              ))}
            </div>
          </Cartao>

          <Cartao>
            <Subtitulo>Relatar um problema e agendar</Subtitulo>
            <form action={relatarProblemaAction} className="space-y-2">
              <Campo rotulo="O que está acontecendo?"><textarea name="descricao" rows={2} className={classeInput} placeholder="Ex.: barulho na suspensão" /></Campo>
              <Campo rotulo="Oficina liberada pela locadora">
                <select name="oficina" className={classeInput}>
                  <option value="propria">Oficina própria da locadora</option>
                  {oficinas.map((o) => <option key={o.id} value={o.prestador!.id}>{o.prestador!.nome}</option>)}
                </select>
              </Campo>
              <Botao>Relatar e agendar</Botao>
              <p className="text-xs text-texto-suave">A oficina diagnostica com fotos e envia o orçamento; a locadora decide quem paga.</p>
            </form>
            {tarefas.length > 0 && (
              <ul className="mt-3 space-y-2 border-t border-borda pt-3 text-sm">
                {tarefas.map((t) => (
                  <li key={t.id} className="rounded-lg bg-superficie-2 p-2">
                    {t.titulo} · {t.parceiro ? t.parceiro.nome : "oficina própria"}
                    {t.aprov_status === "aprovado" && t.quem_paga === "motorista" && (
                      <div className="mt-1 flex items-center justify-between"><span>Mau uso: valor a pagar <span className="font-bold text-primaria">{moeda(t.valor_motorista)}</span></span>
                        {t.motorista_pagou ? <Etiqueta cor="green">pago</Etiqueta> : <form action={pagarMauUsoAction}><input type="hidden" name="tarefa_id" value={t.id} /><Botao variante="secundario">Pagar (Pix)</Botao></form>}
                      </div>
                    )}
                    {t.aprov_status === "aprovado" && t.quem_paga === "locadora" && <div className="text-xs text-emerald-400">Aprovado pela locadora. Sem custo para você.</div>}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>

        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Km da semana</Subtitulo>
            <p className="mb-2 text-xs text-texto-suave">Com foto do painel e digitado. No mês: {limite.kmMes.toLocaleString("pt-BR")} km de {limite.limite.toLocaleString("pt-BR")}.</p>
            <div className="mb-2 h-2 overflow-hidden rounded bg-superficie-2"><div className={`h-full ${limite.nivel === 3 ? "bg-red-500" : limite.nivel > 0 ? "bg-amber-400" : "bg-primaria"}`} style={{ width: `${Math.min(100, (limite.kmMes / limite.limite) * 100)}%` }} /></div>
            <form action={kmSemanalAction} className="space-y-2">
              <Campo rotulo="Km no painel"><input name="km" type="number" min={v.km_atual} defaultValue={v.km_atual} className={classeInput} /></Campo>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="foto" defaultChecked className="h-4 w-4" /> Com foto do painel</label>
              <Botao variante="secundario" className="w-full">Registrar km</Botao>
            </form>
          </Cartao>
          <Cartao>
            <Subtitulo>Vistoria digital mensal</Subtitulo>
            <p className="mb-2 text-xs text-texto-suave">Fotos dos 4 lados, dos pneus e do painel, mais um vídeo curto.</p>
            <form action={vistoriaMensalAction} className="space-y-2"><ChecklistFrota kmPadrao={v.km_atual} comVideo /><Botao variante="secundario" className="w-full">Enviar vistoria mensal</Botao></form>
          </Cartao>
        </div>
      </div>
    </>
  );
}
