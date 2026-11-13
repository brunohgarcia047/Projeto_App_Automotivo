import { cadastrarVeiculo } from "@/actions/cliente";
import { PORTES, type Porte } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function NovoVeiculoPage(props: PageProps<"/cliente/veiculos/novo">) {
  const { erro, primeiro } = await props.searchParams;
  return (
    <div className="mx-auto max-w-md">
      <Titulo sub="Depois do cadastro você faz a vistoria inicial gratuita e o prontuário do veículo começa.">
        Cadastrar veículo
      </Titulo>
      {primeiro && <Aviso tipo="sucesso">Conta criada! Agora cadastre seu primeiro veículo.</Aviso>}
      {erro && <Aviso tipo="erro">{String(erro)}</Aviso>}
      <Cartao>
        <form action={cadastrarVeiculo} className="space-y-4">
          <Campo rotulo="Placa">
            <input name="placa" required className={classeInput} placeholder="ABC1D23" maxLength={7} />
          </Campo>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Marca">
              <input name="marca" required className={classeInput} placeholder="Volkswagen" />
            </Campo>
            <Campo rotulo="Modelo e versão">
              <input name="modelo" required className={classeInput} placeholder="Gol 1.6" />
            </Campo>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Ano">
              <input name="ano" type="number" required min={1980} max={2027} className={classeInput} placeholder="2018" />
            </Campo>
            <Campo rotulo="Km atual">
              <input name="km" type="number" min={0} className={classeInput} placeholder="68500" />
            </Campo>
          </div>
          <Campo rotulo="Porte" ajuda="Usado para calcular serviços por tamanho (ex.: insulfilm).">
            <select name="porte" className={classeInput} defaultValue="hatch">
              {(Object.keys(PORTES) as Porte[]).map((p) => (
                <option key={p} value={p}>{PORTES[p]}</option>
              ))}
            </select>
          </Campo>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="documento" className="mt-1 h-4 w-4" />
            <span>
              Conferi ano e versão com o documento ou o chassi.
              <span className="block text-xs text-texto-suave">
                Evita erro de peça incompatível. Na versão final, uma foto do documento faz isso.
              </span>
            </span>
          </label>
          <Botao className="w-full">Salvar veículo</Botao>
        </form>
      </Cartao>
    </div>
  );
}
