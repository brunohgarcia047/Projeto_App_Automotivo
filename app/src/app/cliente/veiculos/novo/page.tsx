import { cadastrarVeiculo } from "@/actions/cliente";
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
            <Campo rotulo="Modelo">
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
          <Botao className="w-full">Salvar veículo</Botao>
        </form>
      </Cartao>
    </div>
  );
}
