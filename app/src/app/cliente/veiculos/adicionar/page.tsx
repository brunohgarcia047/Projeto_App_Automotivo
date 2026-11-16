import Link from "next/link";
import { Cartao, Titulo } from "@/components/ui";

// Em "Adicionar veículo" aparecem duas opções: veículo próprio ou alugar um veículo de uma locadora parceira.
export default function AdicionarVeiculoPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo>Adicionar veículo</Titulo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/cliente/veiculos/novo"><Cartao className="h-full hover:border-primaria"><div className="mb-2 text-3xl">🚗</div><div className="text-lg font-semibold">Veículo próprio</div></Cartao></Link>
        <Link href="/cliente/locacao"><Cartao className="h-full hover:border-primaria"><div className="mb-2 text-3xl">🔑</div><div className="text-lg font-semibold">Alugar um veículo</div></Cartao></Link>
      </div>
    </div>
  );
}
