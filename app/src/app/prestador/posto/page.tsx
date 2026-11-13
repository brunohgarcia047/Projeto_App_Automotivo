import { salvarPrecosPosto } from "@/actions/prestador";
import { listarPostos, obterPostoDoPrestador, obterPrestador } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function PostoPage(props: PageProps<"/prestador/posto">) {
  const s = await exigirSessao("prestador");
  const sp = await props.searchParams;
  const p = obterPrestador(s.id)!;
  const posto = obterPostoDoPrestador(s.id);
  const concorrentes = listarPostos().filter((x) => x.prestador_id !== s.id && x.gasolina > 0);

  return (
    <>
      <Titulo sub="Atualize o preço diariamente. Sem comissão no litro: o posto paga patrocínio; comissão só em serviços. Aparece no cartão de combustível da Home dos clientes perto de casa e do trabalho.">
        {p.nome}: preços do dia
      </Titulo>
      {sp.salvo && <Aviso tipo="sucesso">Preços atualizados.</Aviso>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Meus preços {posto && <span className="text-xs font-normal text-texto-suave">· atualizado {dataHoraBr(posto.atualizado_em)}</span>}</Subtitulo>
          <form action={salvarPrecosPosto} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Campo rotulo="Gasolina"><input name="gasolina" type="number" step="0.01" defaultValue={posto?.gasolina} className={classeInput} /></Campo>
              <Campo rotulo="Etanol"><input name="etanol" type="number" step="0.01" defaultValue={posto?.etanol} className={classeInput} /></Campo>
              <Campo rotulo="Diesel"><input name="diesel" type="number" step="0.01" defaultValue={posto?.diesel} className={classeInput} /></Campo>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="recarga_eletrica" defaultChecked={posto?.recarga_eletrica === 1} className="h-4 w-4" /> Tenho ponto de recarga elétrica</label>
            <Botao className="w-full">Salvar preços de hoje</Botao>
          </form>
        </Cartao>
        <Cartao>
          <Subtitulo>Outros postos parceiros</Subtitulo>
          <ul className="divide-y divide-borda text-sm">
            {concorrentes.map((c) => (
              <li key={c.id} className="flex justify-between py-1"><span>{c.prestador.nome}</span><span className="text-texto-suave">G {moeda(c.gasolina)} · E {moeda(c.etanol)}</span></li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-texto-suave">Patrocínio: destaque no cartão da Home e na faixa de anúncios. Peça em Divulgação.</p>
        </Cartao>
      </div>
    </>
  );
}
