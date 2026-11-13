import Link from "next/link";
import { painelLocadora } from "@/lib/frota-locacao";
import { exigirFrota } from "@/lib/sessao-frota";
import { moeda } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Cartao, Estatistica, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

export default async function LocacaoHome() {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const p = painelLocadora(ctx.frota.id);
  return (
    <>
      <Titulo sub="Funções de locadora ligadas a este frotista: entrada do cliente, contrato, pagamento semanal, limite de km, manutenção, devolução e proprietários.">Locação</Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao" />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Estatistica rotulo="Pagamentos atrasados (vermelho)" valor={p.pagamentos.vermelho} destaque />
        <Estatistica rotulo="Comprovantes a conferir (amarelo)" valor={p.pagamentos.amarelo} />
        <Estatistica rotulo="Pagamentos aprovados (verde)" valor={p.pagamentos.verde} />
        <Estatistica rotulo="Solicitações pendentes" valor={p.solicitacoesPendentes} />
        <Estatistica rotulo="Contratos sem PDF" valor={p.contratosAguardandoPdf} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Atrasos do motorista (aviso à locadora)</Subtitulo>
          {p.atrasos.length === 0 ? <p className="text-sm text-texto-suave">Nenhum atraso de km semanal ou vistoria mensal. Não há penalidade automática.</p> : (
            <ul className="space-y-1 text-sm">{p.atrasos.map((c) => <li key={c.id}>{c.cliente.nome} · {c.veiculo.placa} <Etiqueta cor="amber">km ou vistoria atrasados</Etiqueta></li>)}</ul>
          )}
        </Cartao>
        <Cartao>
          <Subtitulo>Alertas ao administrativo</Subtitulo>
          <ul className="space-y-1 text-sm">
            {p.oleoAdmin.map((v) => <li key={v.id}><Link href={`/frota/veiculos/${v.id}`} className="text-primaria hover:underline">{v.placa}</Link> passou do prazo da troca de óleo <Etiqueta cor="red">óleo</Etiqueta></li>)}
            {p.limite.map((x) => <li key={x.contrato.id}>{x.contrato.cliente.nome} · {x.contrato.veiculo.placa}: {x.resumo.kmMes.toLocaleString("pt-BR")} km no mês <Etiqueta cor={x.resumo.nivel === 3 ? "red" : "amber"}>{x.resumo.nivel === 3 ? `excedeu: ${moeda(x.resumo.custoExcedente)}` : "perto do limite"}</Etiqueta></li>)}
            {p.orcamentosAguardando > 0 && <li><Link href="/frota/locacao/manutencao" className="text-primaria hover:underline">{p.orcamentosAguardando} orçamento(s) de oficina aguardando sua decisão</Link></li>}
            {p.oleoAdmin.length + p.limite.length + p.orcamentosAguardando === 0 && <li className="text-texto-suave">Nenhum alerta.</li>}
          </ul>
        </Cartao>
      </div>
    </>
  );
}
