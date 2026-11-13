import Link from "next/link";
import { anexarPdfAction, criarContratoAction, encerrarContratoAction } from "@/actions/locacao";
import { carrosDisponiveis, listarContratos } from "@/lib/frota-locacao";
import { listarClientes } from "@/lib/repo";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, moeda } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

export default async function ContratosPage(props: PageProps<"/frota/locacao/contratos">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const busca = typeof sp.q === "string" ? sp.q.trim() : "";
  const contratos = listarContratos(ctx.frota.id, busca);
  const carros = carrosDisponiveis(ctx.frota.id).filter((c) => c.valor_semanal > 0);
  const clientes = listarClientes();
  return (
    <>
      <Titulo sub="O contrato continua em papel: o funcionário escaneia e sobe o PDF. O vínculo do carro só é liberado depois do PDF anexado. Busca por nome, CPF ou placa.">Contratos</Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/contratos" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.novo && <Aviso tipo="sucesso">Contrato #{String(sp.novo)} criado. Anexe o PDF escaneado para liberar o vínculo do carro.</Aviso>}
      {sp.ok && <Aviso tipo="sucesso">PDF anexado. Vínculo contínuo criado e carro liberado ao motorista.</Aviso>}
      {sp.encerrado && <Aviso tipo="sucesso">Contrato encerrado. A conta do cliente foi mantida; saiu só o vínculo com o carro.</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <form className="flex gap-2"><input name="q" defaultValue={busca} className={classeInput} placeholder="Nome, CPF ou placa" /><Botao variante="secundario">Buscar</Botao></form>
          {contratos.length === 0 ? <Vazio>Nenhum contrato.</Vazio> : contratos.map((c) => (
            <Cartao key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">Contrato #{c.id} · {c.cliente.nome}</div>
                  <div className="text-xs text-texto-suave">CPF {c.cliente.documento} · <Link href={`/frota/veiculos/${c.veiculo_id}`} className="text-primaria hover:underline">{c.veiculo.placa}</Link> {c.veiculo.modelo} · {moeda(c.valor_semanal)}/semana · desde {dataBr(c.inicio)}{c.fim ? ` até ${dataBr(c.fim)}` : ""}</div>
                  <div className="text-xs">{c.pdf_nome ? `📄 ${c.pdf_nome}` : "Sem PDF anexado"}</div>
                </div>
                <Etiqueta cor={c.status === "ativo" ? "green" : c.status === "encerrado" ? "zinc" : "amber"}>{c.status === "aguardando_pdf" ? "aguardando PDF" : c.status}</Etiqueta>
              </div>
              {c.status === "aguardando_pdf" && (
                <form action={anexarPdfAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="contrato_id" value={c.id} />
                  <div className="min-w-48 flex-1"><Campo rotulo="Arquivo PDF escaneado" ajuda="Nesta versão digite o nome do arquivo."><input name="pdf" className={classeInput} placeholder="contrato-fulano.pdf" /></Campo></div>
                  <Botao variante="sucesso">Anexar PDF e liberar o carro</Botao>
                </form>
              )}
              {c.status === "ativo" && (
                <form action={encerrarContratoAction} className="mt-3"><input type="hidden" name="contrato_id" value={c.id} /><Botao variante="secundario">Encerrar contrato (sem apagar a conta)</Botao></form>
              )}
            </Cartao>
          ))}
        </div>
        <Cartao>
          <Subtitulo>Novo contrato</Subtitulo>
          <form action={criarContratoAction} className="space-y-2">
            <Campo rotulo="Cliente"><select name="cliente_id" className={classeInput}>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome} · {c.documento}</option>)}</select></Campo>
            <Campo rotulo="Carro disponível"><select name="veiculo_id" className={classeInput}>{carros.map((c) => <option key={c.id} value={c.id}>{c.placa} · {c.modelo} · {moeda(c.valor_semanal)}</option>)}</select></Campo>
            <Campo rotulo="Valor semanal (R$)"><input name="valor_semanal" type="number" className={classeInput} placeholder="padrão do carro" /></Campo>
            <Botao className="w-full">Criar contrato</Botao>
          </form>
        </Cartao>
      </div>
    </>
  );
}
