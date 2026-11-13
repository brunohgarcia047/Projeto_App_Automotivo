import { alternarFrotistaAtivoAction, criarFrotistaAction, salvarModulosFrotista } from "@/actions/admin";
import { listarFrotistas, listarVeiculosFrota, listarUsuariosFrota, modulosAtivos } from "@/lib/frota";
import { moeda } from "@/lib/orcamento";
import { MODULOS, MODULOS_PADRAO, TIPO_FROTISTA_LABEL, type TipoFrotista } from "@/lib/frota-tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Tela do desenvolvedor: cadastro de frotistas, plano e módulos extras (ligar ou desligar por frotista).
export default async function FrotistasAdminPage(props: PageProps<"/admin/frotistas">) {
  const sp = await props.searchParams;
  const frotistas = listarFrotistas();
  return (
    <>
      <Titulo sub="Um único Módulo de Frotas. O tipo da empresa liga os módulos padrão; o administrador do app liga ou desliga módulos extras para cada frotista. Plano: mensalidade de uso; personalização fora do padrão é taxa de implantação à parte.">
        Frotistas
      </Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.criado && <Aviso tipo="sucesso">Frotista criado com oficina própria e um login de administrador.</Aviso>}
      {sp.salvo && <Aviso tipo="sucesso">Módulos e plano salvos.</Aviso>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {frotistas.map((f) => {
            const ativos = modulosAtivos(f);
            return (
              <Cartao key={f.id}>
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-semibold">{f.nome}</div>
                    <div className="text-xs text-texto-suave">{TIPO_FROTISTA_LABEL[f.tipo]} · {f.cidade} · {listarVeiculosFrota(f.id).length} veículos · {listarUsuariosFrota(f.id).length} usuários · {f.mensalidade > 0 ? `${moeda(f.mensalidade)}/mês` : f.plano}</div>
                  </div>
                  <form action={alternarFrotistaAtivoAction}>
                    <input type="hidden" name="frotista_id" value={f.id} />
                    <button><Etiqueta cor={f.ativo ? "green" : "zinc"}>{f.ativo ? "ativo (desativar)" : "inativo (ativar)"}</Etiqueta></button>
                  </form>
                </div>
                <form action={salvarModulosFrotista} className="space-y-3">
                  <input type="hidden" name="frotista_id" value={f.id} />
                  <div className="grid gap-1 sm:grid-cols-2">
                    {Object.entries(MODULOS).map(([k, m]) => (
                      <label key={k} className="flex items-start gap-2 text-sm">
                        <input type="checkbox" name={`modulo_${k}`} defaultChecked={ativos.includes(k)} className="mt-1 h-4 w-4" />
                        <span>
                          {m.nome} {MODULOS_PADRAO[f.tipo].includes(k) ? <span className="text-xs text-texto-suave">(padrão do tipo)</span> : <span className="text-xs text-amber-400">(extra)</span>}
                          <span className="block text-xs text-texto-suave">{m.descricao}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Campo rotulo="Plano"><input name="plano" defaultValue={f.plano} className={classeInput} /></Campo>
                    <Campo rotulo="Mensalidade (R$)"><input name="mensalidade" type="number" defaultValue={f.mensalidade} className={classeInput} /></Campo>
                    <Campo rotulo="Condição"><input name="condicao" defaultValue={f.condicao} className={classeInput} /></Campo>
                  </div>
                  <Botao variante="secundario">Salvar módulos e plano</Botao>
                </form>
              </Cartao>
            );
          })}
        </div>
        <Cartao>
          <Subtitulo>Novo frotista</Subtitulo>
          <form action={criarFrotistaAction} className="space-y-2">
            <Campo rotulo="Nome da empresa"><input name="nome" required className={classeInput} /></Campo>
            <Campo rotulo="Tipo">
              <select name="tipo" className={classeInput}>{(Object.keys(TIPO_FROTISTA_LABEL) as TipoFrotista[]).map((t) => <option key={t} value={t}>{TIPO_FROTISTA_LABEL[t]}</option>)}</select>
            </Campo>
            <Campo rotulo="CNPJ"><input name="documento" className={classeInput} /></Campo>
            <Campo rotulo="Cidade"><input name="cidade" className={classeInput} /></Campo>
            <Campo rotulo="Plano"><input name="plano" defaultValue="mensalidade" className={classeInput} /></Campo>
            <Campo rotulo="Mensalidade (R$)"><input name="mensalidade" type="number" defaultValue={0} className={classeInput} /></Campo>
            <Campo rotulo="Condição"><input name="condicao" className={classeInput} placeholder="Ex.: teste gratuito de 30 dias" /></Campo>
            <Botao className="w-full">Criar frotista</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
