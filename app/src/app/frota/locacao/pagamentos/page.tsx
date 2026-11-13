import Link from "next/link";
import { conferirPagamentoAction } from "@/actions/locacao";
import { listarPagamentosFrota } from "@/lib/frota-locacao";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataBr, moeda } from "@/lib/orcamento";
import { STATUS_PAGAMENTO_LABEL } from "@/lib/frota-tipos";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Titulo, classeInput } from "@/components/ui";

export default async function PagamentosPage(props: PageProps<"/frota/locacao/pagamentos">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const lista = listarPagamentosFrota(ctx.frota.id);
  const cor = { vermelho: "red", amarelo: "amber", verde: "green" } as const;
  return (
    <>
      <Titulo sub="Pix fora do app. O motorista anexa o comprovante; você confere. Vermelho: não pagou. Amarelo: aguardando conferência. Verde: aprovado. O bloqueio do carro é manual (no prontuário do veículo); o app só alerta.">
        Pagamento semanal
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/pagamentos" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      <Cartao>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-texto-suave"><tr><th className="py-1">Semana</th><th className="py-1">Motorista</th><th className="py-1">Carro</th><th className="py-1 text-right">Valor</th><th className="py-1">Situação</th><th className="py-1">Comprovante</th><th></th></tr></thead>
          <tbody className="divide-y divide-borda">
            {lista.map((p) => (
              <tr key={p.id} className={p.status === "vermelho" && p.atrasado ? "bg-red-500/10" : ""}>
                <td className="py-2">{dataBr(p.vencimento)}</td>
                <td className="py-2">{p.contrato.cliente.nome}</td>
                <td className="py-2"><Link href={`/frota/veiculos/${p.contrato.veiculo_id}`} className="text-primaria hover:underline">{p.contrato.veiculo.placa}</Link></td>
                <td className="py-2 text-right">{moeda(p.valor)}</td>
                <td className="py-2">
                  <Etiqueta cor={cor[p.status]}>{STATUS_PAGAMENTO_LABEL[p.status]}</Etiqueta>
                  {p.status === "vermelho" && p.atrasado && <div className="text-xs text-red-400">atrasado: o carro pode ser bloqueado</div>}
                  {p.motivo_recusa && <div className="text-xs text-texto-suave">Recusado: {p.motivo_recusa}</div>}
                </td>
                <td className="py-2 text-xs">{p.comprovante ? `🧾 ${p.comprovante}` : "-"}{p.conferido_por && <div className="text-texto-suave">por {p.conferido_por}</div>}</td>
                <td className="py-2">
                  {p.status === "amarelo" && (
                    <form action={conferirPagamentoAction} className="flex items-end gap-1">
                      <input type="hidden" name="pagamento_id" value={p.id} />
                      <Campo rotulo="Motivo (se recusar)"><input name="motivo" className={`${classeInput} w-36`} /></Campo>
                      <Botao name="decisao" value="aprovar" variante="sucesso">✓</Botao>
                      <Botao name="decisao" value="recusar" variante="secundario">✗</Botao>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-texto-suave">Futuro: integração com Pix Cobrança do banco para a baixa automática (não programado agora).</p>
      </Cartao>
    </>
  );
}
