import { alternarPremiumAction } from "@/actions/cliente";
import { economiaDoCliente, garantiasVigentes, listarAnunciosDoVendedor, obterCliente } from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { moeda } from "@/lib/orcamento";
import Link from "next/link";
import { Botao, Cartao, Etiqueta, Subtitulo, Titulo } from "@/components/ui";

export default async function ContaPage() {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const cfg = obterConfig();
  const economia = economiaDoCliente(s.id);
  const garantias = garantiasVigentes(s.id);
  const anuncios = listarAnunciosDoVendedor(s.id);
  const ehGaragem = cliente.documento.includes("/");

  return (
    <>
      <Titulo sub={`${cliente.telefone} · ${cliente.email || "sem e-mail"} · ${cliente.documento || "documento não informado"} · ${cliente.cidade}`}>
        {cliente.nome} {ehGaragem && <Etiqueta cor="blue">Garagem (CNPJ)</Etiqueta>}
      </Titulo>

      <div className="grid gap-6 lg:grid-cols-3">
        <Cartao className="border-primaria/40">
          <Subtitulo>Plano</Subtitulo>
          <div className="text-2xl font-bold text-primaria">{cliente.premium ? "Premium" : "Grátis"}</div>
          <ul className="mt-2 space-y-1 text-sm text-texto">
            {cliente.premium ? (
              <>
                <li>✓ Promoções dos prestadores antes de todo mundo</li>
                <li>✓ Promoções criadas pelo app</li>
                <li>✓ Juros menores ou zero no parcelamento</li>
              </>
            ) : (
              <>
                <li>✓ Todas as funcionalidades principais</li>
                <li>· Recebe só promoções dos prestadores, depois do Premium</li>
                <li>· Paga juros no parcelamento</li>
              </>
            )}
          </ul>
          <form action={alternarPremiumAction} className="mt-3">
            <Botao variante={cliente.premium ? "secundario" : "primario"} className="w-full">
              {cliente.premium ? "Cancelar Premium" : `Assinar Premium por ${moeda(Number(cfg.preco_premium_mes))}/mês`}
            </Botao>
          </form>
          <p className="mt-2 text-xs text-texto-suave">Nesta versão a assinatura é simulada, sem cobrança. Cliente da proteção veicular parceira ganha Premium grátis.</p>
        </Cartao>

        <Cartao>
          <Subtitulo>Indique um amigo</Subtitulo>
          <div className="rounded-lg bg-superficie-2 p-3 text-center">
            <div className="text-xs text-texto-suave">Seu código</div>
            <div className="text-2xl font-bold tracking-widest text-primaria">{cliente.codigo_indicacao}</div>
          </div>
          <p className="mt-2 text-sm text-texto">
            {ehGaragem ? "Vendedor de veículos (CNPJ) ganha dinheiro por indicação." : "Você (CPF) ganha desconto em serviço a cada amigo que se cadastrar."}
          </p>
          <p className="mt-1 break-all text-xs text-texto-suave">Link: /cadastro?indicacao={cliente.codigo_indicacao}</p>
        </Cartao>

        <Cartao>
          <Subtitulo>Sua economia</Subtitulo>
          <div className="flex items-center gap-3">
            <span className="text-4xl">🏁</span>
            <div>
              <div className="text-2xl font-bold text-primaria">{moeda(economia.total)}</div>
              <div className="text-xs text-texto-suave">em {economia.servicos} serviço(s) concluído(s)</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-texto-suave">
            Os pontos internos não aparecem. O app devolve parte do lucro como benefício: a IA cruza suas necessidades com parceiros de pouco movimento.
          </p>
        </Cartao>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Cartao>
          <Subtitulo>Garantias vigentes</Subtitulo>
          {garantias.length === 0 ? (
            <p className="text-sm text-texto-suave">Nenhuma garantia ativa.</p>
          ) : (
            <ul className="divide-y divide-borda text-sm">
              {garantias.map((g) => (
                <li key={`${g.os.id}-${g.item.id}`} className="flex items-center justify-between py-2">
                  <span>
                    <Link href={`/cliente/os/${g.os.id}`} className="text-primaria hover:underline">OS #{g.os.id}</Link> · {g.item.descricao}
                    <span className="block text-xs text-texto-suave">{g.os.prestador.nome}</span>
                  </span>
                  <Etiqueta cor={g.diasRestantes < 30 ? "amber" : "green"}>vence em {g.diasRestantes} dias</Etiqueta>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
        <Cartao>
          <div className="flex items-center justify-between">
            <Subtitulo>Meus anúncios de venda</Subtitulo>
            <Link href="/cliente/vender" className="text-sm text-primaria hover:underline">Anunciar</Link>
          </div>
          {anuncios.length === 0 ? (
            <p className="text-sm text-texto-suave">Nenhum anúncio. {ehGaragem ? `Garagem tem ${cfg.limite_anuncios_gratis_garagem} anúncios grátis por mês.` : "Particular anuncia grátis."}</p>
          ) : (
            <ul className="divide-y divide-borda text-sm">
              {anuncios.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2">
                  <Link href={`/cliente/anuncios/${a.id}`} className="text-primaria hover:underline">{a.veiculo.marca} {a.veiculo.modelo} · {moeda(a.preco)}</Link>
                  <Etiqueta cor={a.status === "ativo" ? "green" : "zinc"}>{a.status}</Etiqueta>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </>
  );
}
