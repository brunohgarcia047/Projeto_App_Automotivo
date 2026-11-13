import { criarConviteAction, decidirSolicitacaoAction } from "@/actions/locacao";
import { carrosParaAlugar, listarConvites, listarSolicitacoes } from "@/lib/frota-locacao";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr, moeda } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, Vazio, classeInput } from "@/components/ui";

const TIPO: Record<string, string> = { ja_cliente: "Já é cliente da locadora", novo: "Cliente novo", balcao: "Chegou direto na locadora" };

export default async function SolicitacoesPage(props: PageProps<"/frota/locacao/solicitacoes">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const lista = listarSolicitacoes(ctx.frota.id);
  const convites = listarConvites(ctx.frota.id);
  const carros = carrosParaAlugar(ctx.frota.id);
  return (
    <>
      <Titulo sub="Quem já é cliente informa placa ou código e a locadora confirma. Cliente novo vê carros e valor da semana, envia a CNH e a locadora aprova ou recusa. Quem chegou direto na locadora recebe um link ou QR code.">
        Clientes e liberações
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/solicitacoes" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.convite && <Aviso tipo="sucesso">Convite gerado: <span className="font-mono font-bold">{String(sp.convite)}</span>. Link: /cadastro?convite={String(sp.convite)} (na versão final vira QR code).</Aviso>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {lista.length === 0 ? <Vazio>Nenhuma solicitação.</Vazio> : lista.map((s) => (
            <Cartao key={s.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{s.cliente.nome} <span className="text-xs text-texto-suave">CPF {s.cliente.documento}</span></div>
                  <div className="text-xs text-texto-suave">{TIPO[s.tipo]} · {dataHoraBr(s.criado_em)} · {s.documentos}</div>
                  <div className="text-sm">{s.veiculo ? `${s.veiculo.placa} · ${s.veiculo.marca} ${s.veiculo.modelo} · ${moeda(s.veiculo.valor_semanal)}/semana` : s.codigo ? `Informou: ${s.codigo} (não encontrado)` : "Sem carro escolhido"}</div>
                  {s.motivo && <div className="text-xs text-red-400">Motivo da recusa: {s.motivo}</div>}
                </div>
                <Etiqueta cor={s.status === "aprovada" ? "green" : s.status === "pendente" ? "amber" : "red"}>{s.status}</Etiqueta>
              </div>
              {s.status === "pendente" && (
                <form action={decidirSolicitacaoAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="solicitacao_id" value={s.id} />
                  {!s.veiculo && (
                    <Campo rotulo="Liberar o carro">
                      <select name="veiculo_id" className={classeInput}>{carros.map((c) => <option key={c.id} value={c.id}>{c.placa} · {c.modelo}</option>)}</select>
                    </Campo>
                  )}
                  <div className="min-w-48 flex-1"><Campo rotulo="Motivo (se recusar)"><input name="motivo" className={classeInput} /></Campo></div>
                  <Botao name="decisao" value="aprovar" variante="sucesso">Aprovar</Botao>
                  <Botao name="decisao" value="recusar" variante="secundario">Recusar</Botao>
                </form>
              )}
            </Cartao>
          ))}
        </div>
        <div className="space-y-6">
          <Cartao>
            <Subtitulo>Cliente que chegou direto</Subtitulo>
            <form action={criarConviteAction} className="space-y-2">
              <Campo rotulo="Nome"><input name="nome" required className={classeInput} /></Campo>
              <Campo rotulo="CPF"><input name="cpf" className={classeInput} /></Campo>
              <Campo rotulo="Carro liberado"><select name="veiculo_id" className={classeInput}><option value="">Definir depois</option>{carros.map((c) => <option key={c.id} value={c.id}>{c.placa} · {c.modelo}</option>)}</select></Campo>
              <Botao className="w-full">Cadastrar e gerar link / QR code</Botao>
            </form>
            <ul className="mt-3 space-y-1 text-xs">{convites.map((c) => <li key={c.id} className="flex justify-between"><span>{c.nome} · <span className="font-mono">{c.codigo}</span></span><Etiqueta cor={c.usado ? "green" : "amber"}>{c.usado ? "conta criada" : "aguardando"}</Etiqueta></li>)}</ul>
          </Cartao>
        </div>
      </div>
    </>
  );
}
