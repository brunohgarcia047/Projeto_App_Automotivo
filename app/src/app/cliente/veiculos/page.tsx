import Link from "next/link";
import { listarVeiculosDoCliente } from "@/lib/repo";
import { exigirSessao } from "@/lib/sessao";
import { PORTES } from "@/lib/tipos";
import { BotaoLink, Cartao, Etiqueta, Titulo, Vazio } from "@/components/ui";

export default async function VeiculosPage() {
  const s = await exigirSessao("cliente");
  const veiculos = listarVeiculosDoCliente(s.id);
  return (
    <>
      <Titulo sub="Prontuário de cada veículo: km, vistorias, serviços, garantias e laudos.">Meus veículos</Titulo>
      <div className="mb-6"><BotaoLink href="/cliente/veiculos/adicionar">Adicionar veículo</BotaoLink></div>
      {veiculos.length === 0 ? (
        <Vazio>Nenhum veículo cadastrado.</Vazio>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {veiculos.map((v) => (
            <Cartao key={v.id}>
              <div className="flex items-start justify-between">
                <Link href={`/cliente/veiculos/${v.id}`} className="text-lg font-semibold text-primaria hover:underline">{v.marca} {v.modelo}</Link>
                {v.certificado === 1 && <Etiqueta cor="green">Certificado</Etiqueta>}
              </div>
              <p className="text-sm text-texto-suave">{v.placa} · {v.ano} · {PORTES[v.porte]} · {v.km_atual.toLocaleString("pt-BR")} km</p>
            </Cartao>
          ))}
        </div>
      )}
    </>
  );
}
