import { comprarPromocaoAction } from "@/actions/cliente";
import { listarCampanhasAtivas, listarVeiculosDoCliente, obterCliente } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function PromocoesPage(props: PageProps<"/cliente/promocoes">) {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const sp = await props.searchParams;
  const cfg = obterConfig();
  const campanhas = listarCampanhasAtivas(cliente).filter((c) => c.tipo !== "topo_lista");
  const veiculos = listarVeiculosDoCliente(s.id);
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={cliente.premium ? "Você é Premium: vê as promoções dos prestadores antes de todo mundo." : `Promoções dos prestadores aparecem primeiro para o Premium e, depois de ${cfg.horas_exclusivas_premium} horas, para o plano grátis.`}>
        Promoções
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {campanhas.length === 0 ? (
        <Vazio>Nenhuma promoção disponível agora.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {campanhas.map((c) => (
            <Cartao key={c.id} className="border-primaria/40">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-primaria">{c.tipo === "promocao" ? "Promoção rápida" : "Patrocinado"}</div>
                  <div className="text-lg font-bold">{c.titulo}</div>
                  <div className="text-sm text-texto-suave">{c.prestador.nome} · {c.prestador.cidade}</div>
                </div>
                {c.lote > 0 && <Etiqueta cor={c.restantes <= 10 ? "red" : "amber"}>restam {c.restantes} de {c.lote}</Etiqueta>}
              </div>
              <p className="mt-2 text-sm text-texto">{c.descricao}</p>
              {c.preco_promocional > 0 && (
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-primaria">{moeda(c.preco_promocional)}</span>
                  <span className="text-sm text-texto-suave line-through">{moeda(c.preco_normal)}</span>
                  <span className="text-xs text-emerald-400">economia de {moeda(c.preco_normal - c.preco_promocional)}</span>
                </div>
              )}
              {!c.liberadaParaGratis && cliente.premium === 1 && <p className="mt-1 text-xs text-primaria">Exclusivo Premium por enquanto.</p>}
              {c.preco_promocional > 0 && veiculos.length > 0 && (
                <form action={comprarPromocaoAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="campanha_id" value={c.id} />
                  <Campo rotulo="Veículo">
                    <select name="veiculo_id" className={classeInput}>
                      {veiculos.map((v) => (
                        <option key={v.id} value={v.id}>{v.marca} {v.modelo}</option>
                      ))}
                    </select>
                  </Campo>
                  <Campo rotulo="Data">
                    <input name="data_agendada" type="date" min={dataMin} required className={classeInput} />
                  </Campo>
                  <Botao>Comprar</Botao>
                </form>
              )}
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
