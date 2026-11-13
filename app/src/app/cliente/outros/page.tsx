import Link from "next/link";
import { listarCategoriasAprovadas } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import { TIPO_PRECO_LABEL } from "@/lib/tipos";
import { Cartao, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function OutrosPage() {
  await exigirSessao("cliente");
  const categorias = listarCategoriasAprovadas();
  return (
    <>
      <Titulo sub="Serviços alternativos cadastrados pelos prestadores e aprovados pela administração (engate, GNV, lava-rápido móvel, socorro...).">
        Outros serviços
      </Titulo>
      {categorias.length === 0 ? (
        <Vazio>Nenhuma categoria aprovada ainda.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {categorias.map((c) => (
            <Cartao key={c.id}>
              <Link href={`/cliente/outros/${c.id}`} className="text-lg font-semibold text-primaria hover:underline">
                {c.nome}
              </Link>
              <div className="text-sm text-texto-suave">{c.prestador.nome} · {c.prestador.cidade}</div>
              <p className="mt-1 text-sm text-texto">{c.descricao}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {c.atende_domicilio === 1 && <Etiqueta cor="green">Atende a domicílio</Etiqueta>}
                {c.regulada === 1 && <Etiqueta cor="blue">Serviço regulado (licença conferida)</Etiqueta>}
              </div>
              <ul className="mt-2 text-xs text-texto-suave">
                {c.servicos.slice(0, 3).map((sv) => (
                  <li key={sv.id}>
                    {sv.nome} · {sv.tipo_preco === "orcamento" ? TIPO_PRECO_LABEL.orcamento : `${moeda(sv.preco)}${sv.tipo_preco === "hora" ? "/h" : ""}`}
                  </li>
                ))}
              </ul>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
