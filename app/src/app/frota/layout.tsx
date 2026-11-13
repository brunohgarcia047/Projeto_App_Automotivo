import { Navegacao } from "@/components/Navegacao";
import { exigirFrota } from "@/lib/sessao-frota";
import { PAPEL_LABEL, TIPO_FROTISTA_LABEL } from "@/lib/frota-tipos";

// Menu do Módulo de Frotas: depende do papel (administrador, mecânico, comando) e dos módulos ligados.
export default async function FrotaLayout({ children }: LayoutProps<"/frota">) {
  const { usuario, frota, modulos, perm } = await exigirFrota();
  const tem = (m: string) => modulos.includes(m);
  const links: { href: string; rotulo: string }[] = [{ href: "/frota", rotulo: "Painel" }];
  if (tem("turno")) links.push({ href: "/frota/painel", rotulo: "Quadro das viaturas" });
  if (tem("fila_mecanico") && perm.oficina) links.push({ href: "/frota/fila", rotulo: "Fila" });
  if (tem("inventario")) links.push({ href: "/frota/veiculos", rotulo: "Veículos" });
  if (tem("turno")) links.push({ href: "/frota/vistorias-diarias", rotulo: "Vistorias diárias" });
  if (tem("km") && (perm.gestao || perm.somenteConsulta || perm.oficina)) {
    links.push({ href: "/frota/preventiva", rotulo: tem("preventiva_antecipada") ? "Manutenções futuras" : "Preventiva" });
  }
  if (tem("vinculos") && (perm.gestao || perm.somenteConsulta)) links.push({ href: "/frota/busca", rotulo: "Busca por placa" });
  if (tem("locacao") && perm.gestao) links.push({ href: "/frota/locacao", rotulo: "Locação" });
  if (tem("oficina_propria") && perm.oficina) links.push({ href: "/frota/oficina", rotulo: "Minha oficina" });
  if (tem("parceiros") && (perm.gestao || perm.oficina)) links.push({ href: "/frota/parceiros", rotulo: "Parceiros" });
  if (tem("financeiro") && perm.financeiro) links.push({ href: "/frota/financeiro", rotulo: "Financeiro" });
  if (tem("comando") && (perm.somenteConsulta || perm.gestao)) links.push({ href: "/frota/comando", rotulo: "Comando" });
  if (tem("turno") && (perm.somenteConsulta || perm.gestao)) links.push({ href: "/frota/policiais", rotulo: "Policiais" });
  if (perm.gestao) links.push({ href: "/frota/usuarios", rotulo: "Usuários" });
  return (
    <>
      <Navegacao titulo={`${frota.nome} · ${TIPO_FROTISTA_LABEL[frota.tipo]}`} usuario={`${usuario.nome} (${PAPEL_LABEL[usuario.papel]})`} links={links} />
      <main className="mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
