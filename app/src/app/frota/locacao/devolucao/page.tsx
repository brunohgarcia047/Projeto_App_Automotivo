import Link from "next/link";
import { devolverAction, encerrarContratoAction, trocarVeiculoAction } from "@/actions/locacao";
import { carrosDisponiveis, listarContratos } from "@/lib/frota-locacao";
import { listarContestacoes, listarParceiros, parRetiradaDevolucao, listarVistoriasFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { ChecklistFrota, ParVistoriasFrota } from "@/components/VistoriaFrota";
import { ITENS_VISTORIA_FROTA } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function DevolucaoPage(props: PageProps<"/frota/locacao/devolucao">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const contratos = listarContratos(ctx.frota.id).filter((c) => c.status === "ativo");
  const disponiveis = carrosDisponiveis(ctx.frota.id);
  const parceiros = listarParceiros(ctx.frota.id).filter((p) => p.prestador);
  const devolvidoId = typeof sp.veiculo === "string" ? Number(sp.veiculo) : undefined;
  const ultimaVist = devolvidoId ? listarVistoriasFrota(devolvidoId).find((v) => v.tipo === "devolucao") : undefined;
  const par = ultimaVist?.vinculo_id ? parRetiradaDevolucao(ultimaVist.vinculo_id) : {};
  return (
    <>
      <Titulo>
        Devolução, troca e fim de contrato
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/devolucao" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.trocado && <Aviso tipo="sucesso">Troca concluída</Aviso>}
      {ultimaVist && (
        <Cartao className="mb-6 border-primaria/40">
          <Subtitulo>Devolução registrada</Subtitulo>
          <ParVistoriasFrota retirada={par.retirada} devolucao={par.devolucao} contestacoes={par.devolucao ? listarContestacoes(par.devolucao.id) : []} />
          <p className="mt-2 text-xs"><Link href="/frota" className="text-primaria underline">Contestações</Link></p>
        </Cartao>
      )}
      {contratos.length === 0 ? <Vazio>Nenhum contrato ativo.</Vazio> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Cartao>
            <Subtitulo>Devolução</Subtitulo>
            <form action={devolverAction} className="space-y-2">
              <Campo rotulo="Carro devolvido">
                <select name="veiculo_id" className={classeInput}>{contratos.map((c) => <option key={c.id} value={c.veiculo_id}>{c.veiculo.placa} · {c.cliente.nome}</option>)}</select>
              </Campo>
              <ChecklistFrota kmPadrao={0} />
              <div className="rounded-lg border border-borda p-2 text-sm">
                <div className="mb-1 font-semibold">O carro precisa de:</div>
                <label className="flex items-center gap-2"><input type="checkbox" name="lav_lavagem" className="h-4 w-4" /> Lavação</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="lav_higienizacao" className="h-4 w-4" /> Higienização</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="lav_polimento" className="h-4 w-4" /> Polimento</label>
                <Campo rotulo="Onde">
                  <select name="lavacao" className={classeInput} defaultValue="aqui">
                    <option value="aqui">Lavar na oficina própria</option>
                    <option value="parceiro">Enviar ao parceiro</option>
                    <option value="nenhuma">Nada</option>
                  </select>
                </Campo>
                <Campo rotulo="Parceiro de lavação"><select name="parceiro_id" className={classeInput}><option value="">-</option>{parceiros.map((p) => <option key={p.id} value={p.prestador!.id}>{p.prestador!.nome}</option>)}</select></Campo>
              </div>
              <Botao className="w-full">Registrar devolução</Botao>
            </form>
          </Cartao>
          <div className="space-y-6">
            <Cartao>
              <Subtitulo>Troca de veículo</Subtitulo>
              <form action={trocarVeiculoAction} className="space-y-2">
                <Campo rotulo="Contrato"><select name="contrato_id" className={classeInput}>{contratos.map((c) => <option key={c.id} value={c.id}>#{c.id} · {c.cliente.nome} · {c.veiculo.placa}</option>)}</select></Campo>
                <Campo rotulo="Novo carro (disponível)"><select name="novo_veiculo_id" className={classeInput}>{disponiveis.map((d) => <option key={d.id} value={d.id}>{d.placa} · {d.modelo}</option>)}</select></Campo>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1 rounded-lg border border-borda p-2 text-xs"><div className="font-semibold">Devolução</div>{ITENS_VISTORIA_FROTA.map(([k, r]) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name={`dev_${k}`} defaultChecked className="h-3 w-3" />{r}</label>)}<Campo rotulo="Km"><input name="km_devolucao" type="number" className={classeInput} /></Campo></div>
                  <div className="space-y-1 rounded-lg border border-borda p-2 text-xs"><div className="font-semibold">Retirada</div>{ITENS_VISTORIA_FROTA.map(([k, r]) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name={`ret_${k}`} defaultChecked className="h-3 w-3" />{r}</label>)}<Campo rotulo="Km"><input name="km_retirada" type="number" className={classeInput} /></Campo></div>
                </div>
                <Campo rotulo="Lavação do carro devolvido"><select name="lavacao" className={classeInput}><option value="aqui">Lavar aqui</option><option value="parceiro">Parceiro</option><option value="nenhuma">Nada</option></select></Campo>
                <Campo rotulo="Parceiro"><select name="parceiro_id" className={classeInput}><option value="">-</option>{parceiros.map((p) => <option key={p.id} value={p.prestador!.id}>{p.prestador!.nome}</option>)}</select></Campo>
                <Botao variante="secundario" className="w-full">Trocar veículo</Botao>
              </form>
            </Cartao>
            <Cartao>
              <Subtitulo>Fim de contrato</Subtitulo>
              <form action={encerrarContratoAction} className="flex items-end gap-2">
                <div className="flex-1"><Campo rotulo="Contrato"><select name="contrato_id" className={classeInput}>{contratos.map((c) => <option key={c.id} value={c.id}>#{c.id} · {c.cliente.nome}</option>)}</select></Campo></div>
                <Botao variante="secundario">Encerrar</Botao>
              </form>
            </Cartao>
          </div>
        </div>
      )}
    </>
  );
}
