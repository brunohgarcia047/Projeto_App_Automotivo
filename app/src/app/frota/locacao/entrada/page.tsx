import Link from "next/link";
import { entradaProprietarioAction } from "@/actions/locacao";
import { listarEntradas, listarProprietarios } from "@/lib/frota-locacao";
import { listarEventosStatus } from "@/lib/frota";
import { exigirFrota } from "@/lib/sessao-frota";
import { dataHoraBr } from "@/lib/orcamento";
import { ABAS_LOCACAO, SubNav } from "@/components/SubNav";
import { ChecklistFrota } from "@/components/VistoriaFrota";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Subtitulo, Titulo, classeInput } from "@/components/ui";

export default async function EntradaPage(props: PageProps<"/frota/locacao/entrada">) {
  const ctx = await exigirFrota({ modulo: "locacao", permissao: "gestao" });
  const sp = await props.searchParams;
  const props_ = listarProprietarios(ctx.frota.id);
  const entradas = listarEntradas(ctx.frota.id);
  return (
    <>
      <Titulo sub="Os carros pertencem a proprietários parceiros e ficam com a locadora por procuração. Vistoria inicial e três documentos: do veículo, do proprietário e a procuração. A IA lê e compara nome, CPF, placa e RENAVAM; se algo não bater, o carro fica bloqueado com aviso.">
        Entrada de veículo
      </Titulo>
      <SubNav itens={ABAS_LOCACAO} ativo="/frota/locacao/entrada" />
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.veiculo && (Number(sp.incons) > 0
        ? <Aviso tipo="erro">Carro cadastrado e BLOQUEADO: {String(sp.incons)} inconsistência(s) entre os documentos. Veja o aviso no prontuário.</Aviso>
        : <Aviso tipo="sucesso">Carro cadastrado: documentos conferem. Disponível na frota.</Aviso>)}
      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="lg:col-span-2">
          <form action={entradaProprietarioAction} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <Campo rotulo="Proprietário"><select name="proprietario_id" className={classeInput}>{props_.map((p) => <option key={p.id} value={p.id}>{p.nome} · {p.cpf}</option>)}</select></Campo>
              <Campo rotulo="Placa"><input name="placa" required className={classeInput} /></Campo>
              <Campo rotulo="RENAVAM"><input name="renavam" className={classeInput} /></Campo>
              <Campo rotulo="Marca"><input name="marca" className={classeInput} /></Campo>
              <Campo rotulo="Modelo"><input name="modelo" required className={classeInput} /></Campo>
              <Campo rotulo="Ano"><input name="ano" type="number" className={classeInput} /></Campo>
              <Campo rotulo="Aluguel semanal (R$)"><input name="valor_semanal" type="number" defaultValue={650} className={classeInput} /></Campo>
            </div>
            <div className="rounded-lg border border-borda p-3">
              <div className="mb-2 text-sm font-semibold">Dados lidos pela IA dos 3 documentos (simulado: digite o que está escrito em cada um)</div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="space-y-1"><div className="text-xs font-semibold text-texto-suave">Documento do veículo</div><input name="v_nome" className={classeInput} placeholder="Nome" /><input name="v_cpf" className={classeInput} placeholder="CPF" /><input name="v_placa" className={classeInput} placeholder="Placa" /><input name="v_renavam" className={classeInput} placeholder="RENAVAM" /></div>
                <div className="space-y-1"><div className="text-xs font-semibold text-texto-suave">Documento do proprietário</div><input name="p_nome" className={classeInput} placeholder="Nome" /><input name="p_cpf" className={classeInput} placeholder="CPF" /></div>
                <div className="space-y-1"><div className="text-xs font-semibold text-texto-suave">Procuração</div><input name="pr_nome" className={classeInput} placeholder="Nome" /><input name="pr_cpf" className={classeInput} placeholder="CPF" /><input name="pr_placa" className={classeInput} placeholder="Placa" /><input name="pr_renavam" className={classeInput} placeholder="RENAVAM" /></div>
              </div>
              <p className="mt-1 text-xs text-texto-suave">Campo em branco não é comparado.</p>
            </div>
            <div className="rounded-lg border border-borda p-3"><div className="mb-2 text-sm font-semibold">Vistoria inicial</div><ChecklistFrota kmPadrao={0} /></div>
            <Botao>Cadastrar carro e conferir documentos</Botao>
          </form>
        </Cartao>
        <Cartao>
          <Subtitulo>Entradas</Subtitulo>
          <ul className="space-y-3 text-sm">
            {entradas.map((e) => {
              const incons = JSON.parse(e.inconsistencias) as string[];
              const ev = listarEventosStatus(e.veiculo_id).filter((x) => x.de === "bloqueado" && x.para === "disponivel")[0];
              return (
                <li key={e.id} className="rounded-lg bg-superficie-2 p-2">
                  <div className="flex justify-between"><Link href={`/frota/veiculos/${e.veiculo_id}`} className="font-semibold text-primaria hover:underline">{e.placa}</Link><Etiqueta cor={e.resultado === "ok" ? "green" : "red"}>{e.resultado === "ok" ? "conferido" : "inconsistente"}</Etiqueta></div>
                  <div className="text-xs text-texto-suave">{dataHoraBr(e.criado_em)} · status atual: {e.status}</div>
                  {incons.map((i) => <div key={i} className="text-xs text-red-400">{i}</div>)}
                  {ev && <div className="text-xs text-emerald-400">Desbloqueado por {ev.responsavel} em {dataHoraBr(ev.data)}</div>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-texto-suave">A locadora pode desbloquear no prontuário do veículo; o app registra quem desbloqueou e quando.</p>
        </Cartao>
      </div>
    </>
  );
}
