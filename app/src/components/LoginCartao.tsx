"use client";

import { useEffect, useState } from "react";
import { classeInput } from "./ui";

type Estilo = "primario" | "sucesso" | "azul";
const ESTILO: Record<Estilo, string> = {
  primario: "bg-primaria text-primaria-texto hover:bg-primaria-escura",
  sucesso: "bg-destaque text-white hover:opacity-90",
  azul: "bg-blue-600 text-white hover:bg-blue-700",
};

// Botão de entrada do cartão: o primeiro clique abre os campos do login; o segundo envia.
// "cliente": CPF + senha. "empresa": CNPJ (guardado no aparelho) + Admin ou Funcionário + nome + senha.
export function LoginCartao({
  modo,
  acao,
  rotulo,
  estilo,
  erro,
  chaveCnpj,
}: {
  modo: "cliente" | "empresa";
  acao: (formData: FormData) => void | Promise<void>;
  rotulo: string;
  estilo: Estilo;
  erro?: string;
  chaveCnpj?: string;
}) {
  const [aberto, setAberto] = useState(Boolean(erro));
  const [cnpj, setCnpj] = useState("");
  const [papel, setPapel] = useState<"admin" | "funcionario">("admin");

  // O CNPJ fica salvo no aparelho para os próximos logins.
  useEffect(() => {
    if (modo !== "empresa" || !chaveCnpj) return;
    const salvo = window.localStorage.getItem(chaveCnpj);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (salvo) setCnpj(salvo);
  }, [modo, chaveCnpj]);

  return (
    <form
      action={acao}
      className="space-y-3"
      onSubmit={() => {
        if (modo === "empresa" && chaveCnpj && cnpj.trim()) window.localStorage.setItem(chaveCnpj, cnpj.trim());
      }}
    >
      {erro && <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-xs text-red-300">{erro}</p>}
      {aberto && modo === "cliente" && (
        <>
          <input name="documento" required inputMode="numeric" autoComplete="username" placeholder="CPF" className={classeInput} />
          <input name="senha" type="password" required autoComplete="current-password" placeholder="Senha" className={classeInput} />
        </>
      )}
      {aberto && modo === "empresa" && (
        <>
          <input name="cnpj" required inputMode="numeric" value={cnpj} onChange={(e) => setCnpj(e.target.value)} placeholder="CNPJ da empresa" className={classeInput} />
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="radio" name="papel" value="admin" checked={papel === "admin"} onChange={() => setPapel("admin")} /> Admin</label>
            <label className="flex items-center gap-1.5"><input type="radio" name="papel" value="funcionario" checked={papel === "funcionario"} onChange={() => setPapel("funcionario")} /> Funcionário</label>
          </div>
          <input name="nome" required autoComplete="username" placeholder="Seu nome" className={classeInput} />
          <input name="senha" type="password" required autoComplete="current-password" placeholder="Senha" className={classeInput} />
        </>
      )}
      <button
        type={aberto ? "submit" : "button"}
        onClick={aberto ? undefined : () => setAberto(true)}
        className={`inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition ${ESTILO[estilo]}`}
      >
        {rotulo}
      </button>
    </form>
  );
}
