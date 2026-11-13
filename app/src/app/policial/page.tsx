import { entregarViaturaAction, paneAction, relatarProblemaPolicialAction, retirarViaturaAction } from "@/actions/frota-pm";
import { obterFrotista, vinculoAtual } from "@/lib/frota";
import { TIPO_PROBLEMA_LABEL, obterPolicial, viaturaDoPolicial, type TipoProblema } from "@/lib/frota-pm";
import { exigirSessao } from "@/lib/sessao";
import { dataHoraBr } from "@/lib/orcamento";
import { ChecklistFrota } from "@/components/VistoriaFrota";
import { Aviso, Botao, Campo, Cartao, Subtitulo, Titulo, classeInput } from "@/components/ui";

// Tela do policial: bem simples. Retirar viatura (QR code), relatar problema, botão PANE e entregar viatura.
export default async function PolicialHome(props: PageProps<"/policial">) {
  const s = await exigirSessao("policial");
  const p = obterPolicial(s.id)!;
  const f = obterFrotista(p.frotista_id)!;
  const sp = await props.searchParams;
  const v = viaturaDoPolicial(p.id);
  const vin = v ? vinculoAtual(v.id) : undefined;
  return (
    <>
      <Titulo sub="Perfil PM: só as viaturas. O seu perfil pessoal é outro e não aparece aqui.">Olá, {p.nome.split(" ").slice(-2).join(" ")}</Titulo>
      {sp.erro && <Aviso tipo="erro">{String(sp.erro)}</Aviso>}
      {sp.retirada && <Aviso tipo="sucesso">Viatura retirada. Vistoria e km registrados. Bom turno!</Aviso>}
      {sp.entregue && <Aviso tipo="sucesso">Viatura entregue. O vínculo do turno foi encerrado.</Aviso>}
      {sp.relato && <Aviso tipo="sucesso">Problema relatado ao mecânico do batalhão.</Aviso>}
      {sp.pane && (
        <div className="mb-4 rounded-xl border-2 border-red-500 bg-red-500/10 p-4">
          <div className="text-lg font-bold text-red-400">PANE registrado (chamado #{String(sp.pane)})</div>
          <p className="text-sm">Viatura, localização GPS e horário enviados. Ligando para o mecânico do batalhão:</p>
          <a href={`tel:${String(sp.contato ?? "").replace(/\D/g, "")}`} className="mt-2 block rounded-lg bg-red-600 px-4 py-3 text-center text-lg font-bold text-white">📞 {String(sp.contato ?? f.contato_mecanico)}</a>
        </div>
      )}

      {!v ? (
        <Cartao>
          <Subtitulo>Retirar viatura</Subtitulo>
          <p className="mb-3 text-sm text-texto-suave">Escaneie o QR code da viatura (nesta versão, digite o código impresso nela, ex.: VTR-0007), faça a vistoria rápida e informe o km. Viatura em manutenção não pode ser retirada.</p>
          <form action={retirarViaturaAction} className="space-y-2">
            <Campo rotulo="Código do QR da viatura"><input name="qr" required className={`${classeInput} text-lg`} placeholder="VTR-0007" /></Campo>
            <ChecklistFrota kmPadrao={0} />
            <Botao className="w-full py-4 text-lg">Retirar viatura</Botao>
          </form>
        </Cartao>
      ) : (
        <div className="space-y-4">
          <Cartao className="border-primaria/50">
            <div className="text-xs text-texto-suave">Viatura em uso</div>
            <div className="text-2xl font-bold text-primaria">{v.placa}</div>
            <div className="text-sm">{v.marca} {v.modelo} · {v.km_atual.toLocaleString("pt-BR")} km</div>
            {vin && <div className="text-xs text-texto-suave">Turno desde {dataHoraBr(vin.inicio)}</div>}
          </Cartao>

          <form action={paneAction}>
            <input type="hidden" name="lat" value="-26.9194" />
            <input type="hidden" name="lng" value="-49.0661" />
            <button className="w-full rounded-2xl bg-red-600 px-4 py-6 text-2xl font-black tracking-wide text-white shadow-lg hover:bg-red-700">🚨 PANE</button>
            <p className="mt-1 text-center text-xs text-texto-suave">Liga direto para o mecânico do batalhão ({f.contato_mecanico}) e registra viatura, GPS e horário.</p>
          </form>

          <Cartao>
            <Subtitulo>Relatar problema</Subtitulo>
            <form action={relatarProblemaPolicialAction} className="space-y-2">
              <Campo rotulo="Tipo">
                <select name="tipo" className={classeInput}>{(Object.keys(TIPO_PROBLEMA_LABEL) as TipoProblema[]).map((t) => <option key={t} value={t}>{TIPO_PROBLEMA_LABEL[t]}</option>)}</select>
              </Campo>
              <Campo rotulo="O que está acontecendo?"><input name="descricao" required className={classeInput} placeholder="Ex.: barulho na roda dianteira" /></Campo>
              <Botao variante="secundario" className="w-full">Enviar relato</Botao>
            </form>
          </Cartao>

          <Cartao>
            <Subtitulo>Entregar viatura</Subtitulo>
            <form action={entregarViaturaAction} className="space-y-2">
              <ChecklistFrota kmPadrao={v.km_atual} />
              <Botao className="w-full py-3 text-base">Entregar viatura</Botao>
            </form>
          </Cartao>
        </div>
      )}
    </>
  );
}
