import type { ReactNode } from "react";

// Coluna: só o título, ou [título, "d"] para alinhar à direita (valores e números).
// Coluna condicional: use `condicao && "Título"` (quando falsa, a coluna some).
export type Coluna = string | [titulo: string, alinhar: "d"] | false | null | undefined;

// Tabela padrão do app: cabeçalho pequeno e cinza, linhas separadas por filete.
// Uso: <Tabela colunas={["OS", "Cliente", ["Total", "d"]]}>{linhas <tr>}</Tabela>
export function Tabela({ colunas, children }: { colunas: Coluna[]; children: ReactNode }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-xs text-texto-suave">
        <tr>
          {colunas.map((c, i) => {
            if (c === false || c === null || c === undefined) return null;
            const [titulo, alinhar] = typeof c === "string" ? [c, undefined] : c;
            return <th key={i} className={alinhar === "d" ? "py-1 text-right" : "py-1"}>{titulo}</th>;
          })}
        </tr>
      </thead>
      <tbody className="divide-y divide-borda">{children}</tbody>
    </table>
  );
}
