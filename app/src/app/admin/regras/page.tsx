import { salvarRegras } from "@/actions/admin";
import { obterConfig } from "@/lib/db";
import { GRUPOS_CONFIG } from "@/lib/config";
import { listarServicos } from "@/lib/repo";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function RegrasPage(props: PageProps<"/admin/regras">) {
  const sp = await props.searchParams;
  const cfg = obterConfig();
  const servicos = listarServicos();
  return (
    <>
      <Titulo sub="Comissões, preço do Premium, tempos padrão, adicionais do guincho, limite de anúncios das garagens e pesos do ranking. Muda-se o número, não o código.">
        Regras e taxas
      </Titulo>
      {sp.salvo && <Aviso tipo="sucesso">Regras salvas. Já valem para novos cálculos.</Aviso>}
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
          <p className="mt-2 text-xs text-texto-suave">Edição dos tempos padrão pela tela entra na próxima versão; hoje vêm dos dados de exemplo.</p>
        </Cartao>
      </div>
    </>
  );
}
