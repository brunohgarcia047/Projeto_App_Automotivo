import { notFound, redirect } from "next/navigation";
import { solicitarServicoPersonalizado } from "@/actions/cliente";
import { listarVeiculosDoCliente, obterCategoriaPersonalizada } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { TIPO_PRECO_LABEL } from "@/lib/tipos";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function OutrosCategoriaPage(props: PageProps<"/cliente/outros/[id]">) {
  const s = await exigirSessao("cliente");
  const { id } = await props.params;
  const sp = await props.searchParams;
  const cat = obterCategoriaPersonalizada(Number(id));
  if (!cat) notFound();
  if (cat.status !== "aprovado") redirect("/cliente/outros");
  const veiculos = listarVeiculosDoCliente(s.id);
  const hoje = new Date();
  hoje.setDate(hoje.getDate() + 1);
  const dataMin = hoje.toISOString().slice(0, 10);

  return (
    <>
      <Titulo sub={`${cat.prestador.nome} · ${cat.prestador.cidade} · ${cat.prestador.telefone}`}>{cat.nome}</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Cartao>
            <p className="text-texto">{cat.descricao}</p>
            <div className="mt-2 flex gap-1">
              {cat.atende_domicilio === 1 && <Etiqueta cor="green">Atende a domicílio</Etiqueta>}
              {cat.regulada === 1 && <Etiqueta cor="blue">Serviço regulado</Etiqueta>}
            </div>
          </Cartao>
          <Cartao>
            <Subtitulo>Serviços</Subtitulo>
            <ul className="divide-y divide-borda text-sm">
              {cat.servicos.map((sv) => (
                <li key={sv.id} className="py-2">
                  <div className="flex justify-between">
                    <span className="font-medium">{sv.nome}</span>
                    <span>{sv.tipo_preco === "orcamento" ? TIPO_PRECO_LABEL.orcamento : `${moeda(sv.preco)}${sv.tipo_preco === "hora" ? "/h" : ""}`}</span>
                  </div>
                  <div className="text-xs text-texto-suave">
                    {sv.incluido && <>Inclui: {sv.incluido} · </>}tempo médio {sv.tempo_medio_h} h
                    {sv.area_atendimento && <> · área: {sv.area_atendimento}</>}
                    {sv.garantia && <> · garantia: {sv.garantia}</>}
                  </div>
                </li>
              ))}
            </ul>
          </Cartao>
        </div>
        <Cartao>
          <Subtitulo>Solicitar</Subtitulo>
          {veiculos.length === 0 || cat.servicos.length === 0 ? (
            <p className="text-sm text-texto-suave">Cadastre um veículo para solicitar.</p>
          ) : (
            <form action={solicitarServicoPersonalizado} className="space-y-3">
              <Campo rotulo="Serviço">
                <select name="servico_personalizado_id" className={classeInput}>
                  {cat.servicos.map((sv) => (
                    <option key={sv.id} value={sv.id}>{sv.nome}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Veículo">
                <select name="veiculo_id" className={classeInput}>
                  {veiculos.map((v) => (
                    <option key={v.id} value={v.id}>{v.marca} {v.modelo} ({v.placa})</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Data desejada">
                <input name="data_agendada" type="date" min={dataMin} required className={classeInput} />
              </Campo>
              <Campo rotulo="Observações">
                <textarea name="descricao" rows={2} className={classeInput} />
              </Campo>
              <Botao className="w-full">Enviar solicitação</Botao>
              <p className="text-xs text-texto-suave">A categoria foi criada a partir do que o prestador declarou; a responsabilidade pelo serviço é dele.</p>
            </form>
          )}
        </Cartao>
      </div>
    </>
  );
}
