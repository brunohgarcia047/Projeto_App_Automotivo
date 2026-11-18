import { salvarRegras } from "@/actions/admin";
import { obterConfig } from "@/lib/db";
import { GRUPOS_CONFIG } from "@/lib/config";
import { listarServicos } from "@/lib/repo";
import { SimuladorGuincho, SimuladorOS } from "@/components/Simuladores";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function RegrasPage(props: PageProps<"/admin/regras">) {
  const sp = await props.searchParams;
  const cfg = obterConfig();
  const servicos = listarServicos();
  return (
    <>
      <Titulo>
        Regras e taxas
      </Titulo>
      {sp.salvo && <Aviso tipo="sucesso">Regras salvas</Aviso>}
      <form action={salvarRegras} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {GRUPOS_CONFIG.map((g) => (
            <Cartao key={g.titulo}>
              <Subtitulo>{g.titulo}</Subtitulo>
              <div className="space-y-3">
                {g.chaves.map(([chave, rotulo, unidade]) => (
                  <Campo key={chave} rotulo={rotulo} ajuda={unidade}>
                    <input name={chave} type="number" step="any" defaultValue={cfg[chave]} className={classeInput} />
                  </Campo>
                ))}
              </div>
            </Cartao>
          ))}
        </div>
        <Botao>Salvar regras</Botao>
      </form>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <SimuladorOS margemPeca={Number(cfg.margem_peca_oficina)} taxaApp={Number(cfg.taxa_app_cliente)} taxaIndicacao={Number(cfg.taxa_app_indicacao)} />
        <SimuladorGuincho saida={Number(cfg.guincho_saida)} porKm={Number(cfg.guincho_por_km)} noite={Number(cfg.guincho_adicional_noite)} fimSemana={Number(cfg.guincho_adicional_fim_semana)} teto={Number(cfg.guincho_teto_dinamico)} />
      </div>

      <div className="mt-8">
        <Subtitulo>Tempos padrão por serviço</Subtitulo>
        <Cartao>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Categoria</th><th className="py-1">Serviço</th><th className="py-1 text-right">Tempo padrão</th><th className="py-1 text-right">Preço fixo</th><th className="py-1 text-right">Intervalo</th></tr></thead>
            <tbody className="divide-y divide-borda">
              {servicos.map((sv) => (
                <tr key={sv.id}>
                  <td className="py-1 text-xs text-texto-suave">{sv.categoria}</td>
                  <td className="py-1">{sv.nome}</td>
                  <td className="py-1 text-right">{sv.tempo_padrao_h} h</td>
                  <td className="py-1 text-right">{sv.preco_fixo ? `R$ ${sv.preco_fixo}` : "-"}</td>
                  <td className="py-1 text-right text-xs text-texto-suave">{sv.intervalo_km ? `${sv.intervalo_km} km` : ""}{sv.intervalo_meses ? ` / ${sv.intervalo_meses} m` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
      </div>
    </>
  );
}
