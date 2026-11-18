"use client";

import { useEffect, useState } from "react";

function lum(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return 0;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => {
    const v = parseInt(x, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const razao = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// Mostra, ao escolher as cores, se o texto fica legível sobre o botão e sobre o fundo (mínimo recomendado: 4,5 para 1).
export function ContrasteCor({ nomes }: { nomes: { primaria: string; textoPrimaria: string; fundo: string; superficie: string; texto: string } }) {
  const [v, setV] = useState<Record<string, string>>({});
  useEffect(() => {
    const ler = () => {
      const o: Record<string, string> = {};
      for (const k of Object.values(nomes)) o[k] = (document.querySelector(`input[name="${k}"]`) as HTMLInputElement | null)?.value ?? "";
      setV(o);
    };
    ler();
    document.addEventListener("input", ler);
    return () => document.removeEventListener("input", ler);
  }, [nomes]);
  const testes: [string, string, string][] = [
    ["Texto do botão principal", v[nomes.textoPrimaria], v[nomes.primaria]],
    ["Texto sobre o fundo", v[nomes.texto], v[nomes.fundo]],
    ["Texto sobre os cartões", v[nomes.texto], v[nomes.superficie]],
  ];
  return (
    <div className="mt-4 space-y-1.5 text-sm">
      {testes.map(([r, a, b]) => {
        if (!a || !b) return null;
        const x = razao(a, b);
        const ok = x >= 4.5;
        return (
          <div key={r} className="flex items-center justify-between gap-3">
            <span className="text-texto-suave">{r}</span>
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${ok ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700" : "border-red-500/25 bg-red-500/10 text-red-700"}`}>{x.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}:1 {ok ? "legível" : "difícil de ler"}</span>
          </div>
        );
      })}
    </div>
  );
}
