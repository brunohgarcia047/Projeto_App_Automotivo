// Vistoria: um conjunto de peças para todas as telas.
// - ChecklistVistoria: formulário de preenchimento (a lista de itens vem de fora).
// - CartaoVistoria e Divergencias: mostram uma vistoria e as diferenças entre duas.
// - VistoriasLadoALado: OS (oficina, lavação, auto elétrica, pneus, lataria...). ParVistoriasFrota: retirada e devolução da frota.
import { dataHoraBr } from "@/lib/orcamento";
import { TIPO_VISTORIA_LABEL, type Vistoria } from "@/lib/tipos";
import { TIPO_VISTORIA_FROTA_LABEL, type Contestacao, type VistoriaFrota } from "@/lib/frota-tipos";
import { ITENS_VISTORIA, ITENS_VISTORIA_FROTA, type ItemVistoria } from "@/lib/vistoria-itens";
import { Campo, Etiqueta, classeInput } from "./ui";

export { ITENS_VISTORIA, ITENS_VISTORIA_FROTA };

// Formulário de vistoria. Frota acrescenta o vídeo curto (comVideo).
export function ChecklistVistoria({ kmPadrao, itens = ITENS_VISTORIA, comVideo = false }: { kmPadrao: number; itens?: ItemVistoria[]; comVideo?: boolean }) {
  return (
    <>
      {itens.map(([nome, rotulo]) => (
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
        <textarea name="observacoes" rows={2} className={classeInput} placeholder="Observações" />
      </Campo>
    </>
  );
}

// Mesmo formulário para a frota (inclui pneus).
export function ChecklistFrota({ kmPadrao, comVideo = false }: { kmPadrao: number; comVideo?: boolean }) {
  return <ChecklistVistoria kmPadrao={kmPadrao} itens={ITENS_VISTORIA_FROTA} comVideo={comVideo} />;
}

interface DadosCartao {
  titulo: string;
  data: string;
  autor?: string;
  checklist: string; // JSON {item: marcado}
  observacoes: string;
  etiquetas?: React.ReactNode;
  contestacoes?: Contestacao[];
}

export function CartaoVistoria({ v, vazio, itens }: { v?: DadosCartao; vazio: string; itens: ItemVistoria[] }) {
  if (!v) return <div className="rounded-xl border border-dashed border-borda p-3 text-sm text-texto-suave">{vazio}</div>;
  const check = JSON.parse(v.checklist) as Record<string, boolean>;
  return (
    <div className="rounded-xl border border-borda p-3 text-sm">
      <div className="mb-1 flex flex-wrap justify-between gap-1">
        <span className="font-medium">{v.titulo}</span>
        <span className="text-xs text-texto-suave">{dataHoraBr(v.data)}{v.autor ? ` · ${v.autor}` : ""}</span>
      </div>
      <ul className="space-y-0.5 text-xs">
        {itens.filter(([k]) => k in check).map(([k, r]) => (
          <li key={k} className={check[k] ? "text-emerald-700" : "text-red-600"}>{check[k] ? "✓" : "✗"} {r}</li>
        ))}
      </ul>
      {v.etiquetas && <div className="mt-1 flex flex-wrap gap-1">{v.etiquetas}</div>}
      {v.observacoes && <p className="mt-1 text-xs text-texto">{v.observacoes}</p>}
      {v.contestacoes && v.contestacoes.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs">
          {v.contestacoes.map((c) => (
            <li key={c.id} className="rounded bg-amber-400/10 p-2 text-amber-800">
              Contestação: {c.ponto}. {c.justificativa}{c.foto === 1 ? " (com foto)" : ""} ·{" "}
              {c.status === "aberta" ? "aguardando decisão do frotista" : `${c.status} por ${c.decidido_por}: ${c.decisao}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Diferenças entre duas vistorias (itens marcados de um jeito numa e de outro na outra).
export function Divergencias({ a, b, itens, entre }: { a: string; b: string; itens: ItemVistoria[]; entre: string }) {
  const ca = JSON.parse(a) as Record<string, boolean>;
  const cb = JSON.parse(b) as Record<string, boolean>;
  const dif = itens.filter(([k]) => k in ca && k in cb && ca[k] !== cb[k]).map(([, r]) => r);
  if (dif.length === 0) return <p className="text-xs text-emerald-700">Sem divergências</p>;
  return (
    <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-2 text-xs text-amber-800">
      Divergência entre {entre} em: {dif.join("; ")}.
    </div>
  );
}

// ---------- Vistoria de OS ----------
export function VistoriasLadoALado({ vistorias }: { vistorias: Vistoria[] }) {
  const chegada = vistorias.find((v) => v.tipo === "chegada_cliente");
  const entrada = vistorias.find((v) => v.tipo === "entrada_mecanico");
  const saida = vistorias.find((v) => v.tipo === "saida");
  const dados = (v?: Vistoria): DadosCartao | undefined => (v ? { titulo: TIPO_VISTORIA_LABEL[v.tipo], data: v.data, checklist: v.checklist, observacoes: v.observacoes } : undefined);
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <CartaoVistoria v={dados(chegada)} itens={ITENS_VISTORIA} vazio="Cliente ainda não fez a vistoria de chegada." />
        <CartaoVistoria v={dados(entrada)} itens={ITENS_VISTORIA} vazio="Mecânico ainda não fez a vistoria de entrada." />
      </div>
      {chegada && entrada && <Divergencias a={chegada.checklist} b={entrada.checklist} itens={ITENS_VISTORIA} entre="o cliente e o mecânico" />}
      {saida && (
        <div className="rounded-xl bg-superficie-2 p-3 text-sm">
          <span className="font-medium">Vistoria de saída</span> · {dataHoraBr(saida.data)}
          {saida.observacoes && <p className="text-xs text-texto">{saida.observacoes}</p>}
        </div>
      )}
    </div>
  );
}

// ---------- Vistoria de frota ----------
export function ParVistoriasFrota({ retirada, devolucao, contestacoes }: { retirada?: VistoriaFrota; devolucao?: VistoriaFrota; contestacoes?: Contestacao[] }) {
  const dados = (v?: VistoriaFrota, cont?: Contestacao[]): DadosCartao | undefined =>
    v
      ? {
          titulo: TIPO_VISTORIA_FROTA_LABEL[v.tipo], data: v.data, autor: v.autor, checklist: v.checklist, observacoes: v.observacoes, contestacoes: cont,
          etiquetas: (
            <>
              <Etiqueta>{v.km.toLocaleString("pt-BR")} km</Etiqueta>
              {v.fotos === 1 && <Etiqueta cor="green">fotos</Etiqueta>}
              {v.video === 1 && <Etiqueta cor="green">vídeo</Etiqueta>}
              {v.confirmado_usuario === 1 ? <Etiqueta cor="green">usuário confirmou</Etiqueta> : <Etiqueta cor="amber">sem confirmação do usuário</Etiqueta>}
            </>
          ),
        }
      : undefined;
  return (
    <div className="space-y-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <CartaoVistoria v={dados(retirada)} itens={ITENS_VISTORIA_FROTA} vazio="Sem vistoria de retirada." />
        <CartaoVistoria v={dados(devolucao, contestacoes)} itens={ITENS_VISTORIA_FROTA} vazio="Ainda sem vistoria de devolução." />
      </div>
      {retirada && devolucao && <Divergencias a={retirada.checklist} b={devolucao.checklist} itens={ITENS_VISTORIA_FROTA} entre="retirada e devolução" />}
    </div>
  );
}
