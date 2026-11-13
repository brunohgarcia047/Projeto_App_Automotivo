import { concluirParceiroAction, orcamentoParceiroAction } from "@/actions/locacao";
import { listarTarefasDoParceiro } from "@/lib/frota";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

// Trabalhos encaminhados por frotistas (locadora, órgão público ou empresa) a esta oficina ou lavação parceira.
export default async function FrotasPrestadorPage(props: PageProps<"/prestador/frotas">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const tarefas = listarTarefasDoParceiro(s.id);
  return (
    <>
      <Titulo sub="Serviços encaminhados por frotistas parceiros. Em manutenção, faça o diagnóstico com fotos e envie o orçamento separado em peças e mão de obra. Lavação: conclua quando o carro estiver pronto.">Frotas parceiras</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.enviado && <Aviso tipo="sucesso">Orçamento enviado ao frotista. Aguarde a aprovação.</Aviso>}
      {sp.concluido && <Aviso tipo="sucesso">Serviço concluído. O status do veículo foi atualizado.</Aviso>}
      {tarefas.length === 0 ? <Vazio>Nenhum serviço encaminhado.</Vazio> : (
        <div className="space-y-4">
          {tarefas.map((t) => (
            <Cartao key={t.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{t.veiculo.placa} · {t.veiculo.marca} {t.veiculo.modelo} · {t.titulo}</div>
                  <div className="text-xs text-texto-suave">{t.solicitante} · {dataHoraBr(t.criado_em)}</div>
                  <p className="mt-1 text-sm">{t.descricao}</p>
                </div>
                <Etiqueta cor={t.status === "concluida" ? "green" : t.aprov_status === "aprovado" ? "blue" : t.aprov_status === "enviado" ? "amber" : "zinc"}>{t.status === "concluida" ? "concluído" : t.aprov_status === "nenhum" ? "aguardando seu diagnóstico" : `orçamento ${t.aprov_status}`}</Etiqueta>
              </div>
              {t.status !== "concluida" && t.tipo !== "lavacao" && t.aprov_status === "nenhum" && (
                <form action={orcamentoParceiroAction} className="mt-3 space-y-2 border-t border-borda pt-3">
                  <input type="hidden" name="tarefa_id" value={t.id} />
                  <Campo rotulo="Diagnóstico"><textarea name="diagnostico" rows={2} className={classeInput} /></Campo>
                  <div className="grid grid-cols-2 gap-2">
                    <Campo rotulo="Peças (R$)"><input name="pecas" type="number" step="0.01" className={classeInput} /></Campo>
                    <Campo rotulo="Mão de obra (R$)"><input name="mao_de_obra" type="number" step="0.01" className={classeInput} /></Campo>
                  </div>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fotos" className="h-4 w-4" /> Fotos do diagnóstico anexadas</label>
                  <Botao>Enviar orçamento</Botao>
                </form>
              )}
              {t.aprov_status !== "nenhum" && t.tipo !== "lavacao" && <div className="mt-2 text-sm">Peças {moeda(t.orc_pecas)} · mão de obra {moeda(t.orc_mao_obra)}{t.aprov_status === "aprovado" && t.custo_pecas > 0 ? " · as peças serão compradas pela locadora com entrega na sua oficina (você cobra só a mão de obra)" : ""}</div>}
              {t.status !== "concluida" && (t.tipo === "lavacao" || t.aprov_status === "aprovado") && (
                <form action={concluirParceiroAction} className="mt-3"><input type="hidden" name="tarefa_id" value={t.id} /><Botao variante="sucesso">Concluir {t.tipo === "lavacao" ? "lavação" : "serviço"}</Botao></form>
              )}
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
