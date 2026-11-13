import Link from "next/link";
import { decidirOrcamentoAction, liberarReservaAction } from "@/actions/locacao";
import { carrosDisponiveis, reservasDaTarefa, tarefasDeRelato } from "@/lib/frota-locacao";
import { listarPecas } from "@/lib/repo";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { LINHAS_PECA } from "@/lib/tipos";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function ManutencaoLocacaoPage(props: PageProps<"/frota/locacao/manutencao">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const tarefas = tarefasDeRelato(ctx.frota.id);
  const disponiveis = carrosDisponiveis(ctx.frota.id);
  const pecas = listarPecas();
  return (
    <>
      <Titulo sub="O motorista relata o problema e agenda numa oficina liberada pela locadora. A oficina diagnostica com fotos e manda o orçamento separado em peças e mão de obra. Você aprova e define quem paga.">
        Manutenção do carro alugado
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/manutencao" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.reserva && <Aviso tipo="sucesso">Carro reserva liberado com vínculo temporário, vistoria e ligação com a OS do carro principal.</Aviso>}
      <Aviso tipo="info">Não existe campo “desgaste ou mau uso” para o motorista: quem decide é a locadora. Desgaste fica com a locadora, que depois desconta do proprietário. Mau uso fica com o motorista, que recebe o valor no app para pagar.</Aviso>
      {tarefas.length === 0 ? <Vazio>Nenhum relato ou orçamento em aberto.</Vazio> : (
        <div className="space-y-4">
          {tarefas.map((t) => {
            const reservas = reservasDaTarefa(t.id);
            return (
              <Cartao key={t.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold"><Link href={`/frota/veiculos/${t.veiculo_id}`} className="text-primaria hover:underline">{t.veiculo.placa}</Link> · {t.titulo}</div>
                    <div className="text-xs text-texto-suave">{t.solicitante} · {dataHoraBr(t.criado_em)} · {t.parceiro ? `oficina: ${t.parceiro.nome}` : "oficina própria"}</div>
                    <p className="mt-1 text-sm text-texto">{t.descricao}</p>
                    {t.diagnostico && <p className="mt-1 rounded bg-superficie-2 p-2 text-sm">Diagnóstico da oficina (com fotos): {t.diagnostico}</p>}
                  </div>
                  <Etiqueta cor={t.aprov_status === "enviado" ? "amber" : t.aprov_status === "aprovado" ? "green" : t.aprov_status === "recusado" ? "red" : "zinc"}>{t.aprov_status === "nenhum" ? "aguardando diagnóstico" : `orçamento ${t.aprov_status}`}</Etiqueta>
                </div>
                {t.aprov_status === "enviado" && (
                  <form action={decidirOrcamentoAction} className="mt-3 space-y-2 rounded-lg border border-borda p-3">
                    <input type="hidden" name="tarefa_id" value={t.id} />
                    <div className="grid grid-cols-3 gap-2 text-center text-sm">
                      <div className="rounded bg-superficie-2 p-2"><div className="text-xs text-texto-suave">Peças</div><div className="font-bold">{moeda(t.orc_pecas)}</div></div>
                      <div className="rounded bg-superficie-2 p-2"><div className="text-xs text-texto-suave">Mão de obra</div><div className="font-bold">{moeda(t.orc_mao_obra)}</div></div>
                      <div className="rounded bg-superficie-2 p-2"><div className="text-xs text-texto-suave">Total</div><div className="font-bold text-primaria">{moeda(t.orc_pecas + t.orc_mao_obra)}</div></div>
                    </div>
                    <Campo rotulo="Quem paga">
                      <select name="quem_paga" className={classeInput}><option value="locadora">Desgaste: locadora (depois desconta do proprietário)</option><option value="motorista">Mau uso: motorista (recebe o valor no app)</option></select>
                    </Campo>
                    {t.parceiro && (
                      <div className="grid gap-2 sm:grid-cols-3">
                        <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="pecas_locadora" defaultChecked className="h-4 w-4" /> A locadora compra as peças de um lojista do app (entrega na oficina); a oficina cobra só a mão de obra</label>
                        <Campo rotulo="Peça do lojista"><select name="peca_id" className={classeInput}><option value="">Escolher...</option>{pecas.map((p) => <option key={p.id} value={p.id}>{p.familia} · {p.marca} ({LINHAS_PECA[p.linha].nome})</option>)}</select></Campo>
                        <Campo rotulo="Quantidade"><input name="quantidade" type="number" min={1} defaultValue={1} className={classeInput} /></Campo>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Botao name="decisao" value="aprovar" variante="sucesso">Aprovar orçamento</Botao>
                      <Botao name="decisao" value="recusar" variante="secundario">Recusar</Botao>
                    </div>
                  </form>
                )}
                {t.aprov_status === "aprovado" && (
                  <div className="mt-2 text-sm">
                    Aprovado · paga: <span className="font-semibold">{t.quem_paga === "motorista" ? "motorista" : "locadora"}</span>
                    {t.quem_paga === "locadora" && <span className="text-xs text-texto-suave"> · depois desconta do proprietário</span>}
                    {t.quem_paga === "motorista" && <span> · valor {moeda(t.valor_motorista)} {t.motorista_pagou ? <Etiqueta cor="green">motorista pagou</Etiqueta> : <Etiqueta cor="amber">aguardando o motorista</Etiqueta>}</span>}
                  </div>
                )}
                <div className="mt-3 border-t border-borda pt-3">
                  <div className="text-sm font-semibold">Carro reserva</div>
                  {reservas.length > 0 && <ul className="mb-2 text-xs text-texto-suave">{reservas.map((r) => <li key={`${r.id}-${r.inicio}`}>{r.placa} · {r.modelo} · com {r.pessoa_nome} desde {dataHoraBr(r.inicio)}{r.fim ? ` até ${dataHoraBr(r.fim)}` : ""}</li>)}</ul>}
                  <form action={liberarReservaAction} className="flex items-end gap-2">
                    <input type="hidden" name="tarefa_id" value={t.id} />
                    <div className="flex-1"><Campo rotulo="Liberar outro carro (vínculo temporário ligado à OS)"><select name="reserva_id" className={classeInput}>{disponiveis.map((d) => <option key={d.id} value={d.id}>{d.placa} · {d.modelo}</option>)}</select></Campo></div>
                    <Botao variante="secundario">Liberar carro reserva</Botao>
                  </form>
                </div>
              </Cartao>
            );
          })}
        </div>
      )}
      <p className="mt-4 text-xs text-texto-suave">A oficina parceira responde na aba Frotas do painel do prestador.</p>
      <Subtitulo> </Subtitulo>
    </>
  );
}
