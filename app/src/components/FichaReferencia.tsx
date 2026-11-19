import Link from "next/link";
import { fichaTecnica, padroesGerais, type Perfil, type RefDefeito } from "@/lib/referencia";
import { Cartao, Etiqueta, Subtitulo } from "@/components/ui";

// Ficha de manutenção do modelo. Cada valor mostra de onde veio; "a confirmar" avisa para conferir no manual ou na etiqueta do carro.
export function FichaReferencia({ modeloId, perfil, titulo = "Ficha de manutenção do modelo", children }: { modeloId: string; perfil: Perfil; titulo?: string; children?: (campo: string, valor: string) => React.ReactNode }) {
  const f = fichaTecnica(modeloId, perfil);
  if (!f) return null;
  return (
    <Cartao>
      <Subtitulo>{titulo}</Subtitulo>
      <p className="mb-2 text-xs text-texto-suave">{f.modelo.marca} {f.modelo.modelo} · {f.modelo.geracao} · motor {f.modelo.motor}. Referência: a decisão técnica é da oficina.</p>
      <ul className="divide-y divide-borda text-sm">
        {f.campos.map((c) => (
          <li key={c.campo} className="py-1.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span><span className="font-medium">{c.rotulo}:</span> {c.valor}</span>
              <span className="flex items-center gap-2">
                {c.origem === "ajuste_os" ? <Etiqueta cor="green">Ajuste de OS aprovado</Etiqueta> : c.rotuloConfianca ? <Etiqueta cor={c.confianca === "confirmar" || c.confianca === "ia" ? "amber" : "zinc"}>{c.rotuloConfianca}</Etiqueta> : null}
              </span>
            </div>
            {c.confianca === "confirmar" && <div className="text-xs text-amber-700">A confirmar no manual ou na etiqueta do carro.</div>}
            {children?.(c.campo, c.valor)}
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

export function PadroesGerais() {
  const ps = padroesGerais();
  return (
    <Cartao>
      <Subtitulo>Cuidados preventivos gerais</Subtitulo>
      <p className="mb-2 text-xs text-texto-suave">Seu modelo ainda está em análise. Enquanto isso, valem as recomendações gerais dos fabricantes de peças.</p>
      <ul className="divide-y divide-borda text-sm">
        {ps.map((p) => (
          <li key={p.id} className="py-1.5"><span className="font-medium">{p.item}:</span> {p.recomendacao} <span className="text-xs text-texto-suave">({p.quem_recomenda})</span></li>
        ))}
      </ul>
    </Cartao>
  );
}

const COR_GRAV = { alta: "red", media: "amber", baixa: "zinc" } as const;
const ROTULO_GRAV = { alta: "Gravidade alta", media: "Gravidade média", baixa: "Gravidade baixa" } as const;

// Pontos de atenção do MODELO (não do carro). Cada item pode levar a um pedido de orçamento.
export function PontosAtencao({ defeitos, resolvidos, linkOrcamento = true, aviso = "Relatos sobre o modelo, não sobre este carro.", acaoRotulo = "Pedir orçamento na oficina", href }: { href?: string; defeitos: RefDefeito[]; resolvidos?: Record<number, { osId: number; data: string }>; linkOrcamento?: boolean; aviso?: string; acaoRotulo?: string }) {
  if (defeitos.length === 0) return null;
  return (
    <Cartao>
      <Subtitulo>Pontos de atenção do modelo</Subtitulo>
      <p className="mb-2 text-xs text-texto-suave">{aviso}</p>
      <ul className="space-y-2 text-sm">
        {defeitos.map((d) => {
          const r = resolvidos?.[d.id];
          return (
            <li key={d.id} className="rounded-lg border border-borda p-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>{d.defeito}</b>
                <span className="flex gap-1">
                  {r ? <Etiqueta cor="green">Resolvido em OS de {new Date(r.data).toLocaleDateString("pt-BR")}</Etiqueta> : <Etiqueta cor={COR_GRAV[d.gravidade]}>{ROTULO_GRAV[d.gravidade]}</Etiqueta>}
                </span>
              </div>
              {d.versoes && <div className="text-xs text-texto-suave">Versões: {d.versoes}</div>}
              {d.sintoma && <div><span className="font-medium">Sintoma:</span> {d.sintoma}</div>}
              {d.verificar && <div><span className="font-medium">O que verificar:</span> {d.verificar}</div>}
              <div className="text-xs text-texto-suave">Origem: {d.origem_texto || d.origem}</div>
              {linkOrcamento && !r && <Link href={href ?? `/cliente/buscar?q=${encodeURIComponent(d.defeito)}`} className="mt-1 inline-block text-xs font-semibold text-primaria hover:underline">{acaoRotulo}</Link>}
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}
