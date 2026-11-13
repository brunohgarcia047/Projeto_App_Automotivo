import { criarCampanhaAction } from "@/actions/prestador";
import { diaMaisFraco, estatisticasPrestador, listarCampanhasDoPrestador, listarServicos, obterPrestador } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { TIPO_CAMPANHA_LABEL, type TipoCampanha } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function PromocoesPrestadorPage(props: PageProps<"/prestador/promocoes">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const p = obterPrestador(s.id)!;
  const cfg = obterConfig();
  const stats = estatisticasPrestador(s.id);
  const campanhas = listarCampanhasDoPrestador(s.id);
  const servicos = listarServicos(p.categoria);
  const fraco = diaMaisFraco(s.id);
  const podePatrocinar = stats.totalAvaliacoes >= Number(cfg.min_avaliacoes_patrocinio);

  return (
    <>
      <Titulo sub={`Promoção rápida (lote limitado para fazer caixa), topo da lista e faixa da Home. Toda campanha passa pelo administrador. Promoções vão primeiro ao Premium por ${cfg.horas_exclusivas_premium} h.`}>
        Divulgação e patrocínio
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.criada && <Aviso tipo="sucesso">Campanha enviada para aprovação do administrador.</Aviso>}
      <Aviso tipo="info">
        Banner com QR code e link por WhatsApp: o cliente se cadastra pela oficina, já a tem como favorita e paga a taxa menor. Seu link: /cadastro?indicacao=OFICINA-{p.id}.
        Cada cliente indicado gera um ticket de patrocínio (só no início do app).
      </Aviso>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {campanhas.length === 0 ? (
            <Vazio>Nenhuma campanha ainda.</Vazio>
          ) : (
            campanhas.map((c) => (
              <Cartao key={c.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-texto-suave">{TIPO_CAMPANHA_LABEL[c.tipo]}</div>
                    <div className="text-lg font-bold">{c.titulo}</div>
                    <div className="text-sm text-texto-suave">{c.descricao}</div>
                  </div>
                  <Etiqueta cor={c.status === "aprovada" ? "green" : c.status === "pendente" ? "amber" : "zinc"}>{c.status}</Etiqueta>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-texto-suave">
                  {c.preco_promocional > 0 && <span>{moeda(c.preco_promocional)} (de {moeda(c.preco_normal)})</span>}
                  {c.lote > 0 && <span>vendidos {c.vendidos} de {c.lote}</span>}
                  {c.orcamento_diario > 0 && <span>orçamento {moeda(c.orcamento_diario)}/dia</span>}
                  <span>criada {dataHoraBr(c.criado_em)}</span>
                  {c.tipo === "promocao" && c.status === "aprovada" && <span>{c.liberadaParaGratis ? "visível para todos" : "só Premium por enquanto"}</span>}
                </div>
              </Cartao>
            ))
          )}
        </div>

        <Cartao>
          <Subtitulo>Nova campanha</Subtitulo>
          {!podePatrocinar && <p className="mb-2 text-xs text-amber-400">Patrocinar exige {cfg.min_avaliacoes_patrocinio} avaliações (você tem {stats.totalAvaliacoes}). Promoção rápida está liberada.</p>}
          <form action={criarCampanhaAction} className="space-y-2">
            <Campo rotulo="Tipo">
              <select name="tipo" className={classeInput}>
                {(Object.keys(TIPO_CAMPANHA_LABEL) as TipoCampanha[]).map((t) => <option key={t} value={t}>{TIPO_CAMPANHA_LABEL[t]}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Título"><input name="titulo" required className={classeInput} defaultValue={`${servicos[0]?.nome ?? "Serviço"} de ${fraco.dia}: lote promocional`} /></Campo>
            <Campo rotulo="Descrição"><textarea name="descricao" rows={2} className={classeInput} defaultValue={`${fraco.dia.charAt(0).toUpperCase() + fraco.dia.slice(1)} com pouco movimento. Lote limitado.`} /></Campo>
            <Campo rotulo="Serviço">
              <select name="servico_id" className={classeInput} defaultValue="">
                <option value="">Qualquer</option>
                {servicos.map((sv) => <option key={sv.id} value={sv.id}>{sv.nome}</option>)}
              </select>
            </Campo>
            <div className="grid grid-cols-2 gap-2">
              <Campo rotulo="Preço normal"><input name="preco_normal" type="number" step="1" className={classeInput} /></Campo>
              <Campo rotulo="Preço promocional"><input name="preco_promocional" type="number" step="1" className={classeInput} /></Campo>
              <Campo rotulo="Lote (0 = sem limite)"><input name="lote" type="number" min={0} defaultValue={50} className={classeInput} /></Campo>
              <Campo rotulo="Orçamento diário (patrocínio)"><input name="orcamento_diario" type="number" min={0} defaultValue={0} className={classeInput} /></Campo>
            </div>
            <Botao className="w-full">Enviar para aprovação</Botao>
          </form>
          <p className="mt-2 text-xs text-texto-suave">Topo da lista cobra quando o cliente abre o perfil; faixa da Home por visualização. Avaliação continua pesando.</p>
        </Cartao>
      </div>
    </>
  );
}
