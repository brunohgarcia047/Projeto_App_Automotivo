import { redirect } from "next/navigation";
import { salvarPecaCatalogoAction } from "@/actions/prestador";
import { listarPecasDaAutopeca, obterPrestador } from "@/lib/repo";
import { exigirDono } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { LINHAS_PECA, type LinhaPeca } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Catálogo da autopeça parceira: preço, estoque, garantia e prazo de cada linha de peça (aparece no comparador das oficinas).
export default async function CatalogoPage(props: PageProps<"/prestador/catalogo">) {
  const s = await exigirDono();
  if (obterPrestador(s.id)?.categoria !== "autopeca") redirect("/prestador");
  const sp = await props.searchParams;
  const pecas = listarPecasDaAutopeca(s.id);
  const linhas = Object.keys(LINHAS_PECA) as LinhaPeca[];
  return (
    <>
      <Titulo sub={`${pecas.length} peças cadastradas`}>Catálogo de peças</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.salvo && <Aviso tipo="sucesso">Peça salva</Aviso>}
      <Cartao className="mb-6">
        <Subtitulo>Cadastrar peça</Subtitulo>
        <form action={salvarPecaCatalogoAction} className="grid gap-3 sm:grid-cols-4">
          <Campo rotulo="Família (ex.: Filtro de óleo)"><input name="familia" required className={classeInput} /></Campo>
          <Campo rotulo="Linha"><select name="linha" className={classeInput}>{linhas.map((l) => <option key={l} value={l}>{LINHAS_PECA[l].nome}</option>)}</select></Campo>
          <Campo rotulo="Marca"><input name="marca" required className={classeInput} /></Campo>
          <Campo rotulo="Código"><input name="codigo" className={classeInput} /></Campo>
          <Campo rotulo="Preço (R$)"><input name="preco" type="number" step="0.01" min={0} required className={classeInput} /></Campo>
          <Campo rotulo="Garantia (meses)"><input name="garantia_meses" type="number" min={0} defaultValue={6} className={classeInput} /></Campo>
          <Campo rotulo="Estoque"><input name="estoque" type="number" min={0} defaultValue={10} className={classeInput} /></Campo>
          <Campo rotulo="Prazo (dias)"><input name="prazo_dias" type="number" min={0} defaultValue={1} className={classeInput} /></Campo>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="seguranca" className="h-4 w-4" /> Peça de segurança</label>
          <div className="sm:col-span-4"><Botao>Cadastrar</Botao></div>
        </form>
      </Cartao>
      <Cartao>
        <Subtitulo>Peças</Subtitulo>
        {pecas.length === 0 ? <p className="text-sm text-texto-suave">Nenhuma peça cadastrada.</p> : (
          <ul className="divide-y divide-borda text-sm">
            {pecas.map((p) => (
              <li key={p.id} className="py-2">
                <form action={salvarPecaCatalogoAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="peca_id" value={p.id} />
                  <input type="hidden" name="familia" value={p.familia} />
                  <input type="hidden" name="linha" value={p.linha} />
                  <input type="hidden" name="marca" value={p.marca} />
                  <input type="hidden" name="codigo" value={p.codigo} />
                  <input type="hidden" name="garantia_meses" value={p.garantia_meses} />
                  <input type="hidden" name="prazo_dias" value={p.prazo_dias} />
                  {p.seguranca ? <input type="hidden" name="seguranca" value="on" /> : null}
                  <span className="min-w-56 flex-1">{p.familia} · {LINHAS_PECA[p.linha].nome} · {p.marca} <span className="text-xs text-texto-suave">{p.codigo}</span></span>
                  <label className="text-xs">Preço <input name="preco" type="number" step="0.01" defaultValue={p.preco} className="w-24 rounded border border-borda bg-superficie-2 px-1 py-1" /></label>
                  <label className="text-xs">Estoque <input name="estoque" type="number" defaultValue={p.estoque} className="w-20 rounded border border-borda bg-superficie-2 px-1 py-1" /></label>
                  <span className="text-xs text-texto-suave">{moeda(p.preco)}</span>
                  <Botao variante="secundario">Salvar</Botao>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </>
  );
}
