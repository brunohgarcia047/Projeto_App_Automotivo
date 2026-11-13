import { salvarConfigLocadora } from "@/actions/locacao";
import { listarVeiculosFrota } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function ConfigLocadoraPage(props: PageProps<"/frota/locacao/config">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const f = ctx.frota;
  const veiculos = listarVeiculosFrota(f.id);
  return (
    <>
      <Titulo sub="Valor semanal de cada carro, limite de km, custo do km excedente, comissão e taxa fixa do proprietário.">Configurações da locadora</Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/config" />
      {sp.salvo && <Aviso tipo="sucesso">Configurações salvas.</Aviso>}
      <form action={salvarConfigLocadora} className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Regras</Subtitulo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Limite de km mensal"><input name="limite_km_mensal" type="number" defaultValue={f.limite_km_mensal} className={classeInput} /></Campo>
            <Campo rotulo="Custo do km excedente (R$)"><input name="custo_km_excedente" type="number" step="0.01" defaultValue={f.custo_km_excedente} className={classeInput} /></Campo>
            <Campo rotulo="Primeiro aviso (km)"><input name="alerta_km_1" type="number" defaultValue={f.alerta_km_1} className={classeInput} /></Campo>
            <Campo rotulo="Segundo aviso (km)"><input name="alerta_km_2" type="number" defaultValue={f.alerta_km_2} className={classeInput} /></Campo>
            <Campo rotulo="Comissão da locadora" ajuda="fração (0.10 = 10%)"><input name="comissao_pct" type="number" step="0.01" defaultValue={f.comissao_pct} className={classeInput} /></Campo>
            <Campo rotulo="Taxa fixa do proprietário (R$)"><input name="taxa_fixa" type="number" step="0.01" defaultValue={f.taxa_fixa} className={classeInput} /></Campo>
            <Campo rotulo="Periodicidade da taxa fixa" ajuda="Pendente: confirmar com a Car Locações se é mensal ou trimestral."><select name="taxa_fixa_periodo" defaultValue={f.taxa_fixa_periodo} className={classeInput}><option value="semanal">semanal</option><option value="mensal">mensal</option><option value="trimestral">trimestral</option></select></Campo>
            <Campo rotulo="Intervalo da troca de óleo (km)"><input name="intervalo_oleo_km" type="number" defaultValue={f.intervalo_oleo_km} className={classeInput} /></Campo>
          </div>
        </Cartao>
        <Cartao>
          <Subtitulo>Valor semanal de cada carro (R$)</Subtitulo>
          <div className="space-y-2">
            {veiculos.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 text-sm"><span>{v.placa} · {v.modelo}</span><input name={`valor_${v.id}`} type="number" defaultValue={v.valor_semanal} className={`${classeInput} w-28`} /></div>
            ))}
          </div>
        </Cartao>
        <div className="lg:col-span-2"><Botao>Salvar configurações</Botao></div>
      </form>
    </>
  );
}
