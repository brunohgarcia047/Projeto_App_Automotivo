import Link from "next/link";
import { Cartao, Titulo } from "@/components/ui";

// Em "Adicionar veículo" aparecem duas opções: veículo próprio ou alugar um veículo de uma locadora parceira.
export default function AdicionarVeiculoPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo sub="Escolha como o veículo entra na sua conta.">Adicionar veículo</Titulo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/cliente/veiculos/novo"><Cartao className="h-full hover:border-primaria"><div className="mb-2 text-3xl">🚗</div><div className="text-lg font-semibold">Veículo próprio</div><p className="text-sm text-texto-suave">Cadastre placa, modelo, ano e km. O prontuário começa com a vistoria inicial grátis.</p></Cartao></Link>
        <Link href="/cliente/locacao"><Cartao className="h-full hover:border-primaria"><div className="mb-2 text-3xl">🔑</div><div className="text-lg font-semibold">Alugar um veículo</div><p className="text-sm text-texto-suave">Veja as locadoras parceiras, os carros e o valor da semana. A placa só vale se bater com o carro liberado para o seu CPF.</p></Cartao></Link>
      </div>
    </div>
  );
}
