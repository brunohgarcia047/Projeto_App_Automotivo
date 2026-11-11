// Seletor da linha de peça (seção 29) com uma frase curta explicando cada linha.
import { LINHAS_PECA, type LinhaPeca } from "@/lib/tipos";

export function SeletorLinha({ nome = "linha", valor, compacto = false }: { nome?: string; valor: LinhaPeca; compacto?: boolean }) {
  if (compacto) {
    return (
      <select name={nome} defaultValue={valor} className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs">
        {(Object.keys(LINHAS_PECA) as LinhaPeca[]).map((l) => (
          <option key={l} value={l}>{LINHAS_PECA[l].nome}</option>
        ))}
      </select>
    );
  }
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {(Object.keys(LINHAS_PECA) as LinhaPeca[]).map((l) => (
        <label key={l} className="flex cursor-pointer items-start gap-2 rounded-lg border border-zinc-200 bg-white p-2 text-sm has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50">
          <input type="radio" name={nome} value={l} defaultChecked={valor === l} className="mt-1" />
          <span>
            <span className="font-medium">{LINHAS_PECA[l].nome}</span>
            <span className="block text-xs text-zinc-500">{LINHAS_PECA[l].explicacao}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
