import Link from "next/link";
import { cadastrarVeiculoFrota } from "@/actions/frota";
import { custosDaFrota, listarVeiculosFrota, vinculoAtual } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { moeda } from "@/lib/orcamento";
import { STATUS_VEICULO_COR, STATUS_VEICULO_LABEL, type StatusVeiculoFrota } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";
import { ChecklistFrota } from "@/components/VistoriaFrota";

export default async function VeiculosFrotaPage(props: PageProps<"/frota/veiculos">) {
  const ctx = await exigirFrota({ modulo: "inventario" });
  const sp = await props.searchParams;
  const filtro = (typeof sp.status === "string" && sp.status in STATUS_VEICULO_LABEL ? sp.status : undefined) as StatusVeiculoFrota | undefined;
  const veiculos = listarVeiculosFrota(ctx.frota.id, filtro);
  const custos = ctx.perm.financeiro ? custosDaFrota(ctx.frota) : [];
  const custoDe = (id: number) => custos.find((c) => c.veiculo.id === id);
  const locadora = ctx.frota.tipo === "locadora";

  return (
    <>
      <Titulo sub="Cada veículo tem um status único, que muda só por ações no app, com data, hora e responsável.">Inventário de veículos</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/frota/veiculos" className={`rounded-full px-3 py-1 ${!filtro ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}>Todos</Link>
        {(Object.keys(STATUS_VEICULO_LABEL) as StatusVeiculoFrota[]).map((s) => (
          <Link key={s} href={`/frota/veiculos?status=${s}`} className={`rounded-full px-3 py-1 ${filtro === s ? "bg-primaria text-primaria-texto" : "border border-borda bg-superficie"}`}>{STATUS_VEICULO_LABEL[s]}</Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Cartao>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-texto-suave">
                <tr><th className="py-1">Placa</th><th className="py-1">Veículo</th><th className="py-1 text-right">Km</th><th className="py-1">Status</th><th className="py-1">Com quem</th>{ctx.perm.financeiro && <th className="py-1 text-right">Custo total</th>}</tr>
              </thead>
              <tbody className="divide-y divide-borda">
                {veiculos.map((v) => {
                  const vin = vinculoAtual(v.id);
                  const c = custoDe(v.id);
                  return (
                    <tr key={v.id}>
                      <td className="py-2"><Link href={`/frota/veiculos/${v.id}`} className="font-semibold text-primaria hover:underline">{v.placa}</Link></td>
                      <td className="py-2">{v.marca} {v.modelo} {v.ano || ""}</td>
                      <td className="py-2 text-right">{v.km_atual.toLocaleString("pt-BR")}</td>
                      <td className="py-2"><Etiqueta cor={STATUS_VEICULO_COR[v.status]}>{STATUS_VEICULO_LABEL[v.status]}</Etiqueta></td>
                      <td className="py-2 text-xs text-texto-suave">{vin ? vin.pessoa_nome : "-"}</td>
                      {ctx.perm.financeiro && (
                        <td className="py-2 text-right">{moeda(c?.total ?? 0)} {c?.gastandoDemais && <Etiqueta cor="red">gastando demais</Etiqueta>}</td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Cartao>
        </div>

        {ctx.perm.gestao && (
          <Cartao>
            <Subtitulo>Adicionar veículo</Subtitulo>
            <form action={cadastrarVeiculoFrota} className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Campo rotulo="Placa"><input name="placa" required className={classeInput} /></Campo>
                <Campo rotulo="Ano"><input name="ano" type="number" className={classeInput} /></Campo>
                <Campo rotulo="Marca"><input name="marca" className={classeInput} /></Campo>
                <Campo rotulo="Modelo"><input name="modelo" required className={classeInput} /></Campo>
                <Campo rotulo="RENAVAM"><input name="renavam" className={classeInput} /></Campo>
                {locadora && <Campo rotulo="Aluguel semanal (R$)"><input name="valor_semanal" type="number" className={classeInput} /></Campo>}
              </div>
              <p className="text-xs text-texto-suave">Documentos, fotos e vistoria de entrada ficam no prontuário.</p>
              <ChecklistFrota kmPadrao={0} />
              <Botao className="w-full">Cadastrar com vistoria de entrada</Botao>
              {locadora && <p className="text-xs text-texto-suave">Carros de proprietários parceiros entram por Locação &gt; Entrada de veículo (com conferência dos documentos).</p>}
            </form>
          </Cartao>
        )}
      </div>
    </>
  );
}
