import { publicarAnuncio } from "@/actions/cliente";
import { listarVeiculosDoCliente, obterCliente } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { defeitoResolvidoEmOS, defeitosDoModelo } from "@/lib/referencia";
import { PontosAtencao } from "@/components/FichaReferencia";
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
  const escolhido = veiculos.find((x) => x.id === Number(sp.veiculo)) ?? veiculos[0];
  const pontos = escolhido ? defeitosDoModelo(escolhido.marca, escolhido.modelo, { perfil: "anuncio" }) : [];
  const resolvidos = Object.fromEntries(pontos.map((d) => [d.id, escolhido ? defeitoResolvidoEmOS(escolhido.id, d) : null]).filter(([, r]) => r)) as Record<number, { osId: number; data: string }>;

  return (
    <div className="mx-auto max-w-2xl">
      <Titulo sub={ehGaragem ? `Garagem (CNPJ): até ${cfg.limite_anuncios_gratis_garagem} anúncios grátis por mês; acima disso é pago. Venda e financiamento fecham na sua loja.` : "Particular (CPF) anuncia grátis. Quem já usa o app tem o histórico do carro e pode pedir a cautelar para o selo Certificado."}>
        Anunciar veículo
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {veiculos.length > 1 && (
        <form className="mb-4 flex flex-wrap items-end gap-2">
          <Campo rotulo="Ver pontos de atenção do modelo de">
            <select name="veiculo" defaultValue={escolhido?.id} className={classeInput}>{veiculos.map((x) => <option key={x.id} value={x.id}>{x.marca} {x.modelo} {x.ano}</option>)}</select>
          </Campo>
          <Botao variante="secundario">Ver</Botao>
        </form>
      )}
      {pontos.length > 0 && (
        <div className="mb-4">
          <PontosAtencao defeitos={pontos} resolvidos={resolvidos} acaoRotulo="Resolver antes de vender: pedir orçamento" aviso="Os compradores verão estes pontos no anúncio (relatos sobre o modelo). Resolver antes de vender valoriza o carro; o app aponta o serviço para cada item." />
        </div>
      )}
      <Cartao>
        <form action={publicarAnuncio} className="space-y-4">
          <Campo rotulo="Veículo">
            <select name="veiculo_id" className={classeInput} defaultValue={escolhido?.id}>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.marca} {v.modelo} {v.ano} · {v.km_atual.toLocaleString("pt-BR")} km {v.certificado ? "· cautelar aprovada" : ""}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Preço pedido (R$)">
            <input name="preco" type="number" min={1000} step="100" required className={classeInput} placeholder="Ex.: 65000" />
          </Campo>
          <Campo rotulo="Descrição">
            <textarea name="descricao" rows={3} className={classeInput} placeholder="Descrição" />
          </Campo>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="fotos_padrao" defaultChecked className="mt-1 h-4 w-4" />
            <span>
              Fotos
            </span>
          </label>
          <div>
            <div className="mb-1 text-sm font-medium">Defeitos (opcional)</div>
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
            <div className="mb-1 font-semibold text-texto">Classificação</div>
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
