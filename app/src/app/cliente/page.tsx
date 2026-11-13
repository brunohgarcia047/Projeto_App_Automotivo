import Link from "next/link";
import {
  alertasDoVeiculo,
  economiaDoCliente,
  listarCampanhasAtivas,
  listarFavoritos,
  listarOSDoCliente,
  listarPostos,
  listarVeiculosDoCliente,
  obterCliente,
} from "@/lib/repo";
import { obterConfig } from "@/lib/db";
import { exigirSessao } from "@/lib/sessao";
import { dataBr, moeda } from "@/lib/orcamento";
import { CATEGORIAS, PORTES, TIPO_OS_LABEL } from "@/lib/tipos";
import { Cartao, Etiqueta, EtiquetaStatus, Semaforo, Subtitulo, Vazio, classeInput } from "@/components/ui";

const ICONES: { href: string; rotulo: string; icone: string }[] = [
  { href: "/cliente/buscar?categoria=oficina", rotulo: "Oficinas parceiras", icone: "🔧" },
  { href: "/cliente/postos", rotulo: "Posto mais próximo", icone: "⛽" },
  { href: "/cliente/veiculos", rotulo: "Seu veículo", icone: "🚗" },
  { href: "/cliente/conta", rotulo: "Seu cadastro", icone: "👤" },
  { href: "/cliente/chamadas", rotulo: "Lataria (leilão)", icone: "🛠️" },
  { href: "/cliente/outros", rotulo: "Outros serviços", icone: "➕" },
];

export default async function ClienteHome() {
  const s = await exigirSessao("cliente");
  const cliente = obterCliente(s.id)!;
  const cfg = obterConfig();
  const veiculos = listarVeiculosDoCliente(s.id);
  const ordens = listarOSDoCliente(s.id).filter((o) => !["concluida", "cancelada", "recusada"].includes(o.status)).slice(0, 4);
  const campanhas = listarCampanhasAtivas(cliente).slice(0, 3);
  const postos = listarPostos(cliente).filter((p) => p.gasolina > 0).slice(0, 2);
  const favoritos = listarFavoritos(s.id).slice(0, 4);
  const economia = economiaDoCliente(s.id);

  return (
    <>
      {/* Topo: ícones das abas principais (seção 4) */}
      <div className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {ICONES.map((i) => (
          <Link key={i.href} href={i.href} className="flex flex-col items-center gap-1 rounded-xl border border-borda bg-superficie p-3 text-center hover:border-primaria">
            <span className="text-2xl">{i.icone}</span>
            <span className="text-xs font-medium text-texto">{i.rotulo}</span>
          </Link>
        ))}
      </div>

      {/* Faixa rotativa de anúncios patrocinados (seção 4) */}
      <div className="mb-6 overflow-hidden rounded-xl border border-primaria/40 bg-gradient-to-r from-primaria/15 to-superficie">
        <div className="faixa-anuncios">
          {[
            { titulo: cfg.banner_titulo, texto: cfg.banner_texto, href: "/cliente/promocoes", prestador: "Patrocinado" },
            ...campanhas.map((c) => ({
              titulo: c.titulo,
              texto: `${c.prestador.nome}${c.preco_promocional ? ` · ${moeda(c.preco_promocional)} (de ${moeda(c.preco_normal)})` : ""}${c.lote ? ` · restam ${c.restantes}` : ""}`,
              href: "/cliente/promocoes",
              prestador: c.tipo === "promocao" ? "Promoção" : "Patrocinado",
            })),
          ]
            .slice(0, 3)
            .map((b, i) => (
              <Link key={i} href={b.href} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-primaria">{b.prestador}</div>
                  <div className="text-lg font-bold text-texto">{b.titulo}</div>
                  <div className="text-sm text-texto-suave">{b.texto}</div>
                </div>
                <span className="rounded-lg bg-primaria px-3 py-2 text-xs font-bold text-primaria-texto">Ver</span>
              </Link>
            ))}
        </div>
      </div>

      {/* Lupa de busca com IA (seção 4) */}
      <form action="/cliente/buscar" className="mb-8 flex flex-col gap-2 sm:flex-row">
        <input name="q" className={`${classeInput} sm:flex-1`} placeholder="O que seu carro precisa? Ex.: trocar pneus, barulho ao frear, insulfilm..." />
        <select name="veiculo" className={`${classeInput} sm:w-56`} defaultValue={veiculos[0]?.id}>
          {veiculos.map((v) => (
            <option key={v.id} value={v.id}>{v.marca} {v.modelo}</option>
          ))}
        </select>
        <button className="rounded-lg bg-primaria px-5 py-2 text-sm font-bold text-primaria-texto hover:bg-primaria-escura">🔍 Buscar</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section>
            <Subtitulo>Meus veículos</Subtitulo>
            {veiculos.length === 0 ? (
              <Vazio>
                Você ainda não cadastrou nenhum veículo. <Link href="/cliente/veiculos/adicionar" className="text-primaria underline">Cadastrar</Link>
              </Vazio>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {veiculos.map((v) => {
                  const alertas = alertasDoVeiculo(v);
                  return (
                    <Cartao key={v.id}>
                      <div className="flex items-start justify-between">
                        <div>
                          <Link href={`/cliente/veiculos/${v.id}`} className="text-lg font-semibold text-primaria hover:underline">
                            {v.marca} {v.modelo}
                          </Link>
                          <p className="text-sm text-texto-suave">
                            {v.placa} · {v.ano} · {PORTES[v.porte]} · {v.km_atual.toLocaleString("pt-BR")} km
                          </p>
                        </div>
                        {v.certificado === 1 && <Etiqueta cor="green">Certificado</Etiqueta>}
                      </div>
                      {alertas.length > 0 ? (
                        <ul className="mt-3 space-y-1 text-sm">
                          {alertas.slice(0, 3).map((a) => (
                            <li key={a.servico.id} className="flex items-center gap-2">
                              <Semaforo cor={a.semaforo} />
                              <Link href={`/cliente/buscar?servico=${a.servico.id}&veiculo=${v.id}`} className="hover:underline">{a.servico.nome}</Link>
                              <span className="text-xs text-texto-suave">{a.motivo}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-texto-suave">Nenhuma manutenção próxima pelo manual.</p>
                      )}
                    </Cartao>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <Subtitulo>Em andamento</Subtitulo>
            {ordens.length === 0 ? (
              <Vazio>Nenhum pedido em andamento. Use a busca acima para começar.</Vazio>
            ) : (
              <div className="space-y-2">
                {ordens.map((o) => (
                  <Link
                    key={o.id}
                    href={`/cliente/os/${o.id}`}
                    className="flex items-center justify-between rounded-lg border border-borda bg-superficie px-4 py-3 hover:bg-superficie-2"
                  >
                    <div>
                      <span className="font-medium">OS #{o.id}</span>{" "}
                      <span className="text-sm text-texto-suave">{o.servico?.nome ?? o.descricao.slice(0, 40)} · {o.prestador.nome}</span>
                      <div className="text-xs text-texto-suave">{o.veiculo.marca} {o.veiculo.modelo} · {dataBr(o.data_agendada)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Etiqueta>{TIPO_OS_LABEL[o.tipo]}</Etiqueta>
                      <EtiquetaStatus status={o.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {/* Mascote / economia (seção 2 e 3) */}
          <Cartao className="border-primaria/40">
            <div className="flex items-center gap-3">
              <span className="text-4xl">🏁</span>
              <div>
                <div className="text-xs text-texto-suave">Você já economizou com o app</div>
                <div className="text-2xl font-bold text-primaria">{moeda(economia.total)}</div>
                <div className="text-xs text-texto-suave">
                  {economia.servicos} serviço(s) concluído(s) · {cliente.premium ? "Premium: promoções antes de todo mundo" : `Premium por ${moeda(Number(cfg.preco_premium_mes))}/mês vê promoções antes`}
                </div>
              </div>
            </div>
            {!cliente.premium && (
              <Link href="/cliente/conta" className="mt-3 block text-center text-sm font-semibold text-primaria hover:underline">Conhecer o Premium</Link>
            )}
          </Cartao>

          {/* Combustível perto de casa e trabalho (seção 4) */}
          <Cartao>
            <div className="mb-2 flex items-center justify-between">
              <Subtitulo>Combustível perto de você</Subtitulo>
              <Link href="/cliente/postos" className="text-xs text-primaria hover:underline">ver todos</Link>
            </div>
            {postos.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum posto parceiro ainda.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {postos.map((p) => (
                  <li key={p.id} className="flex items-center justify-between">
                    <span>
                      <span className="font-medium">{p.prestador.nome}</span>
                      <span className="block text-xs text-texto-suave">{p.distancia} km {p.prestador.patrocinado ? "· patrocinado" : ""}</span>
                    </span>
                    <span className="text-right text-xs">
                      <span className="block font-semibold text-texto">G {moeda(p.gasolina)}</span>
                      <span className="text-texto-suave">E {moeda(p.etanol)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          <Cartao>
            <div className="mb-2 flex items-center justify-between">
              <Subtitulo>Favoritos</Subtitulo>
              <Link href="/cliente/favoritos" className="text-xs text-primaria hover:underline">ver todos</Link>
            </div>
            {favoritos.length === 0 ? (
              <p className="text-sm text-texto-suave">Marque seus prestadores favoritos para agendar mais rápido.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {favoritos.map((f) => (
                  <li key={f.id}>
                    <Link href={`/cliente/prestadores/${f.id}`} className="text-primaria hover:underline">{f.nome}</Link>
                    <span className="text-xs text-texto-suave"> · {CATEGORIAS[f.categoria]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      </div>
    </>
  );
}
