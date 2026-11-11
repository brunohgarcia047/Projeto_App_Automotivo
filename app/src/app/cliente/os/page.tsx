import Link from "next/link";
import { listarOSDoCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { dataBr } from "@/lib/orcamento";
import { TIPO_OS_LABEL } from "@/lib/tipos";
import { Etiqueta, EtiquetaStatus, Titulo, Vazio } from "@/components/ui";

export default async function MeusPedidosPage() {
  const s = await exigirSessao("cliente");
  const ordens = listarOSDoCliente(s.id);
  return (
    <>
      <Titulo sub="Todas as ordens de serviço que você abriu.">Meus pedidos</Titulo>
      {ordens.length === 0 ? (
        <Vazio>Nenhum pedido ainda.</Vazio>
      ) : (
        <div className="space-y-2">
          {ordens.map((o) => (
            <Link
              key={o.id}
              href={`/cliente/os/${o.id}`}
              className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-4 py-3 hover:bg-zinc-50"
            >
              <div>
                <span className="font-medium">OS #{o.id}</span>{" "}
                <span className="text-sm text-zinc-600">{o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}</span>
                <div className="text-xs text-zinc-500">
                  {o.veiculo.marca} {o.veiculo.modelo} · {dataBr(o.data_agendada)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta>
                <EtiquetaStatus status={o.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
