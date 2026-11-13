// Vistorias lado a lado (seção 30): a do cliente na chegada e a do mecânico na entrada.
import { dataHoraBr } from "@/lib/orcamento";
import { TIPO_VISTORIA_LABEL, type Vistoria } from "@/lib/tipos";
import { classeInput, Campo } from "./ui";

export const ITENS_VISTORIA: [string, string][] = [
  ["frente_ok", "Frente sem avarias"],
  ["tras_ok", "Traseira sem avarias"],
  ["lado_esq_ok", "Lado esquerdo sem avarias"],
  ["lado_dir_ok", "Lado direito sem avarias"],
  ["interior_ok", "Interior sem danos"],
  ["painel_ok", "Painel fotografado (km e luzes)"],
];

export function ChecklistVistoria({ kmPadrao }: { kmPadrao: number }) {
  return (
    <>
      <p className="text-xs text-texto-suave">
        Nesta versão é um checklist. Na versão final cada item pede foto (quatro lados, interior e painel).
      </p>
      {ITENS_VISTORIA.map(([nome, rotulo]) => (
        <label key={nome} className="flex items-center gap-2 text-sm">
          <input type="checkbox" name={nome} defaultChecked className="h-4 w-4" />
          {rotulo}
        </label>
      ))}
      <Campo rotulo="Km no painel">
        <input name="km" type="number" min={0} defaultValue={kmPadrao} className={classeInput} />
      </Campo>
      <Campo rotulo="Observações">
        <textarea name="observacoes" rows={2} className={classeInput} placeholder="Ex.: risco na porta direita" />
      </Campo>
    </>
  );
}

function CartaoVistoria({ v, vazio }: { v?: Vistoria; vazio: string }) {
  if (!v) return <div className="rounded-lg border border-dashed border-borda p-3 text-sm text-texto-suave">{vazio}</div>;
  const check = JSON.parse(v.checklist) as Record<string, boolean>;
  return (
    <div className="rounded-lg border border-borda p-3 text-sm">
      <div className="mb-1 flex justify-between">
        <span className="font-medium">{TIPO_VISTORIA_LABEL[v.tipo]}</span>
        <span className="text-xs text-texto-suave">{dataHoraBr(v.data)}</span>
      </div>
      <ul className="space-y-0.5 text-xs">
        {ITENS_VISTORIA.map(([nome, rotulo]) => (
          <li key={nome} className={check[nome] ? "text-emerald-400" : "text-red-400"}>
            {check[nome] ? "✓" : "✗"} {rotulo}
          </li>
        ))}
      </ul>
      {v.observacoes && <p className="mt-1 text-xs text-texto">{v.observacoes}</p>}
    </div>
  );
}

export function VistoriasLadoALado({ vistorias }: { vistorias: Vistoria[] }) {
  const chegada = vistorias.find((v) => v.tipo === "chegada_cliente");
  const entrada = vistorias.find((v) => v.tipo === "entrada_mecanico");
  const saida = vistorias.find((v) => v.tipo === "saida");
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <CartaoVistoria v={chegada} vazio="Cliente ainda não fez a vistoria de chegada." />
        <CartaoVistoria v={entrada} vazio="Mecânico ainda não fez a vistoria de entrada." />
      </div>
      {chegada && entrada && <Divergencias a={chegada} b={entrada} />}
      {saida && (
        <div className="rounded-lg bg-superficie-2 p-3 text-sm">
          <span className="font-medium">Vistoria de saída</span> · {dataHoraBr(saida.data)}
          {saida.observacoes && <p className="text-xs text-texto">{saida.observacoes}</p>}
          <p className="text-xs text-texto-suave">O cliente tem 24 h para contestar; depois vale o aceite tácito.</p>
        </div>
      )}
    </div>
  );
}

function Divergencias({ a, b }: { a: Vistoria; b: Vistoria }) {
  const ca = JSON.parse(a.checklist) as Record<string, boolean>;
  const cb = JSON.parse(b.checklist) as Record<string, boolean>;
  const dif = ITENS_VISTORIA.filter(([nome]) => ca[nome] !== cb[nome]);
  if (dif.length === 0) return <p className="text-xs text-emerald-400">As duas vistorias batem. Nenhuma divergência.</p>;
  return (
    <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-2 text-xs text-amber-300">
      Divergência entre as vistorias em: {dif.map(([, r]) => r).join("; ")}. O app registra as duas e, em disputa, reúne
      as provas; a decisão final é das partes.
    </div>
  );
}
