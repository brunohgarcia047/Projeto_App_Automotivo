// Vistorias do Módulo de Frotas: checklist de preenchimento e as duas vistorias lado a lado.
import { dataHoraBr } from "@/lib/orcamento";
import { ITENS_VISTORIA_FROTA, TIPO_VISTORIA_FROTA_LABEL, type Contestacao, type VistoriaFrota } from "@/lib/frota-tipos";
import { Campo, Etiqueta, classeInput } from "./ui";

export function ChecklistFrota({ kmPadrao, comVideo = false }: { kmPadrao: number; comVideo?: boolean }) {
  return (
    <>
      <p className="text-xs text-texto-suave">Nesta versão é um checklist. Na versão final cada item pede foto (4 lados, pneus e painel).</p>
      {ITENS_VISTORIA_FROTA.map(([nome, rotulo]) => (
        <label key={nome} className="flex items-center gap-2 text-sm">
          <input type="checkbox" name={nome} defaultChecked className="h-4 w-4" />
          {rotulo}
        </label>
      ))}
      {comVideo && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="video" defaultChecked className="h-4 w-4" /> Vídeo curto anexado
        </label>
      )}
      <Campo rotulo="Km no painel">
        <input name="km" type="number" min={0} defaultValue={kmPadrao} className={classeInput} />
      </Campo>
      <Campo rotulo="Observações">
        <textarea name="observacoes" rows={2} className={classeInput} placeholder="Ex.: risco na porta direita" />
      </Campo>
    </>
  );
}

function Cartao1({ v, vazio, contestacoes }: { v?: VistoriaFrota; vazio: string; contestacoes?: Contestacao[] }) {
  if (!v) return <div className="rounded-lg border border-dashed border-borda p-3 text-sm text-texto-suave">{vazio}</div>;
  const check = JSON.parse(v.checklist) as Record<string, boolean>;
  return (
    <div className="rounded-lg border border-borda p-3 text-sm">
      <div className="mb-1 flex flex-wrap justify-between gap-1">
        <span className="font-medium">{TIPO_VISTORIA_FROTA_LABEL[v.tipo]}</span>
        <span className="text-xs text-texto-suave">{dataHoraBr(v.data)} · {v.autor}</span>
      </div>
      <ul className="space-y-0.5 text-xs">
        {ITENS_VISTORIA_FROTA.filter(([k]) => k in check).map(([k, r]) => (
          <li key={k} className={check[k] ? "text-emerald-400" : "text-red-400"}>{check[k] ? "✓" : "✗"} {r}</li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap gap-1">
        <Etiqueta>{v.km.toLocaleString("pt-BR")} km</Etiqueta>
        {v.fotos === 1 && <Etiqueta cor="green">fotos</Etiqueta>}
        {v.video === 1 && <Etiqueta cor="green">vídeo</Etiqueta>}
        {v.confirmado_usuario === 1 ? <Etiqueta cor="green">usuário confirmou</Etiqueta> : <Etiqueta cor="amber">sem confirmação do usuário</Etiqueta>}
      </div>
      {v.observacoes && <p className="mt-1 text-xs text-texto">{v.observacoes}</p>}
      {contestacoes && contestacoes.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs">
          {contestacoes.map((c) => (
            <li key={c.id} className="rounded bg-amber-400/10 p-2 text-amber-300">
              Contestação: {c.ponto}. {c.justificativa}{c.foto === 1 ? " (com foto)" : ""} ·{" "}
              {c.status === "aberta" ? "aguardando decisão do frotista" : `${c.status} por ${c.decidido_por}: ${c.decisao}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Retirada e devolução lado a lado, com divergências destacadas.
export function ParVistoriasFrota({ retirada, devolucao, contestacoes }: { retirada?: VistoriaFrota; devolucao?: VistoriaFrota; contestacoes?: Contestacao[] }) {
  const dif: string[] = [];
  if (retirada && devolucao) {
    const a = JSON.parse(retirada.checklist) as Record<string, boolean>;
    const b = JSON.parse(devolucao.checklist) as Record<string, boolean>;
    for (const [k, r] of ITENS_VISTORIA_FROTA) if (k in a && k in b && a[k] !== b[k]) dif.push(r);
  }
  return (
    <div className="space-y-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <Cartao1 v={retirada} vazio="Sem vistoria de retirada." />
        <Cartao1 v={devolucao} vazio="Ainda sem vistoria de devolução." contestacoes={contestacoes} />
      </div>
      {retirada && devolucao && (
        dif.length === 0 ? (
          <p className="text-xs text-emerald-400">As duas vistorias batem. Nenhuma divergência.</p>
        ) : (
          <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-2 text-xs text-amber-300">
            Divergência entre retirada e devolução em: {dif.join("; ")}. O usuário pode concordar ou contestar; o frotista revê e decide. Sem acordo, resolvem fora do app.
          </div>
        )
      )}
    </div>
  );
}
