import { abrirChamada } from "@/actions/cliente";
import { listarVeiculosDoCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { Aviso, Botao, Campo, Cartao, Titulo, classeInput } from "@/components/ui";

export default async function NovaChamadaPage(props: PageProps<"/cliente/chamadas/nova">) {
  const s = await exigirSessao("cliente");
  const { erro } = await props.searchParams;
  const veiculos = listarVeiculosDoCliente(s.id);
  return (
    <div className="mx-auto max-w-lg">
      <Titulo sub="Para batidas leves: para-choque, capô ou para-lama amassado, lanterna trincada. A chamada apita nas latoarias próximas.">
        Abrir chamada de médio reparo
      </Titulo>
      {erro && <Aviso tipo="erro">{String(erro)}</Aviso>}
      <Aviso tipo="info">
        Danos graves (capotamento, estrutura) não entram no leilão: agende uma avaliação presencial gratuita no perfil da
        latoaria. Seguradora fica fora do app por enquanto.
      </Aviso>
      <Cartao>
        <form action={abrirChamada} className="space-y-4">
          <Campo rotulo="Veículo">
            <select name="veiculo_id" className={classeInput}>
              {veiculos.map((v) => (
                <option key={v.id} value={v.id}>{v.marca} {v.modelo} ({v.placa})</option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Descreva o dano">
            <textarea name="descricao" rows={4} required className={classeInput} placeholder="Ex.: bati atrás de outro carro, para-choque dianteiro quebrado e capô levemente amassado" />
          </Campo>
          <div className="space-y-1 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="fotos_externas" defaultChecked className="h-4 w-4" /> Fotos externas anexadas (obrigatório)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="fotos_internas" className="h-4 w-4" /> Fotos internas anexadas (se possível)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="video" className="h-4 w-4" /> Vídeo anexado</label>
            <p className="text-xs text-texto-suave">Nesta versão as fotos são simuladas por checkbox.</p>
          </div>
          <Botao className="w-full">Enviar para as latoarias próximas</Botao>
        </form>
      </Cartao>
    </div>
  );
}
