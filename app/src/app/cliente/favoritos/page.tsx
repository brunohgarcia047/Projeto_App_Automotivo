import Link from "next/link";
import { alternarFavoritoAction } from "@/actions/cliente";
import { estatisticasPrestador, listarCampanhasAtivas, listarFavoritos, listarOSDoCliente, obterCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { CATEGORIAS } from "@/lib/tipos";
import { Botao, Cartao, Estrelas, Etiqueta, EtiquetaStatus, Titulo, Vazio } from "@/components/ui";

export default async function FavoritosPage() {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const favoritos = listarFavoritos(s.id);
  const ordens = listarOSDoCliente(s.id);
  const campanhas = listarCampanhasAtivas(cliente);

  return (
    <>
      <Titulo sub="Seus prestadores favoritos: solicite serviços, acompanhe agendamentos e veja promoções. Favorito vindo pelo QR da oficina paga a taxa menor (5%).">
        Favoritos
      </Titulo>
      {favoritos.length === 0 ? (
        <Vazio>Nenhum favorito ainda. Marque a estrela no perfil de um prestador.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {favoritos.map((p) => {
            const stats = estatisticasPrestador(p.id);
            const agendadas = ordens.filter((o) => o.prestador_id === p.id && !["concluida", "cancelada", "recusada"].includes(o.status));
            const promos = campanhas.filter((c) => c.prestador_id === p.id && c.tipo === "promocao");
            return (
              <Cartao key={p.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/cliente/prestadores/${p.id}`} className="text-lg font-semibold text-primaria hover:underline">{p.nome}</Link>
                    <div className="text-xs text-texto-suave">{CATEGORIAS[p.categoria]} · {p.cidade}</div>
                    <Estrelas nota={stats.mediaAvaliacao} />
                  </div>
                  <form action={alternarFavoritoAction}>
                    <input type="hidden" name="prestador_id" value={p.id} />
                    <input type="hidden" name="voltar" value="/cliente/favoritos" />
                    <button className="text-2xl text-primaria" title="Remover dos favoritos">★</button>
                  </form>
                </div>
                {agendadas.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {agendadas.map((o) => (
                      <li key={o.id} className="flex items-center justify-between">
                        <Link href={`/cliente/os/${o.id}`} className="hover:underline">OS #{o.id} · {o.servico?.nome ?? o.descricao.slice(0, 30)} · {dataBr(o.data_agendada)}</Link>
                        <EtiquetaStatus status={o.status} />
                      </li>
                    ))}
                  </ul>
                )}
                {promos.length > 0 && (
                  <div className="mt-3 rounded-lg bg-primaria/10 p-2 text-sm">
                    {promos.map((c) => (
                      <div key={c.id} className="flex items-center justify-between">
                        <span>{c.titulo}</span>
                        <Link href="/cliente/promocoes" className="text-xs font-semibold text-primaria">comprar</Link>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex gap-2">
                  <Link href={`/cliente/prestadores/${p.id}`} className="rounded-lg bg-primaria px-3 py-1.5 text-xs font-bold text-primaria-texto">Solicitar serviço</Link>
                  {p.telefone && <Etiqueta>{p.telefone}</Etiqueta>}
                </div>
              </Cartao>
            );
          })}
        </div>
      )}
      <div className="mt-6 hidden"><Botao>.</Botao></div>
    </>
  );
}
