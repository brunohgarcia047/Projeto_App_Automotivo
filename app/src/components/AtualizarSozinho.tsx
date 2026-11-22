"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Recarrega os dados da tela de tempos em tempos (sem piscar), para novas mensagens aparecerem sozinhas.
// Não atualiza enquanto alguém está digitando um texto, para não atrapalhar.
export default function AtualizarSozinho({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      const el = document.activeElement;
      const digitando = el instanceof HTMLTextAreaElement && el.value.length > 0;
      if (!document.hidden && !digitando) router.refresh();
    }, segundos * 1000);
    return () => clearInterval(t);
  }, [router, segundos]);
  return null;
}
