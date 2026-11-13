import { publicarAnuncio } from "@/actions/cliente";
import { listarVeiculosDoCliente, obterCliente } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { CLASSIFICACAO_LABEL, DEFEITOS_REPASSE } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function VenderPage(props: PageProps<"/cliente/vender">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const cfg = obterConfig();
  const veiculos = listarVeiculosDoCliente(s.id);
  const ehGaragem = cliente.documento.includes("/");

  return (
    <div className="mx-auto max-w-2xl">
      <Titulo sub={ehGaragem ? `Garagem (CNPJ): até ${cfg.limite_anuncios_gratis_garagem} anúncios grátis por mês; acima disso é pago. Venda e financiamento fecham na sua loja.` : "Particular (CPF) anuncia grátis. Quem já usa o app tem o histórico do carro e pode pedir a cautelar para o selo Certificado."}>
        Anunciar veículo
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <Cartao>
        <form action={publicarAnuncio} className="space-y-4">
          <Campo rotulo="Veículo">
            <select name="veiculo_id" className={classeInput}>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.marca} {v.modelo} {v.ano} · {v.km_atual.toLocaleString("pt-BR")} km {v.certificado ? "· cautelar aprovada" : ""}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Preço pedido (R$)" ajuda="O app mostra uma faixa estimada e dicas; o preço final é seu.">
            <input name="preco" type="number" min={1000} step="100" required className={classeInput} placeholder="Ex.: 65000" />
          </Campo>
          <Campo rotulo="Descrição">
            <textarea name="descricao" rows={3} className={classeInput} placeholder="Único dono, revisões em dia, pneus novos..." />
          </Campo>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="fotos_padrao" defaultChecked className="mt-1 h-4 w-4" />
            <span>
              Fotos no padrão do app (frente, traseira, laterais, painel, interior, estofamento)
              <span className="block text-xs text-texto-suave">Nesta versão as fotos são simuladas.</span>
            </span>
          </label>
          <div>
            <div className="mb-1 text-sm font-medium">Oportunidade de repasse: marque os defeitos (opcional)</div>
            <p className="mb-2 text-xs text-texto-suave">O app mostra o custo estimado de cada reparo nos parceiros para o comprador calcular a margem.</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {DEFEITOS_REPASSE.map(([chave, nome, custo]) => (
                <label key={chave} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="defeito" value={chave} className="h-4 w-4" />
                  {nome} <span className="text-xs text-texto-suave">(~{moeda(custo)})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="rounded-lg bg-superficie-2 p-3 text-xs text-texto-suave">
            <div className="mb-1 font-semibold text-texto">Como o anúncio será classificado</div>
            {Object.entries(CLASSIFICACAO_LABEL).map(([k, v]) => (
              <div key={k}><span className="font-medium text-texto">{v.nome}:</span> {v.explicacao}</div>
            ))}
          </div>
          <Botao className="w-full">Publicar anúncio</Botao>
        </form>
      </Cartao>
    </div>
  );
}
