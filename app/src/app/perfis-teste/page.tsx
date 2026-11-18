import { redirect } from "next/navigation";
import Link from "next/link";
import { entrarPerfilTeste, entrarComoAdmin } from "@/actions/sessao";
import { db } from "@/lib/db";
import { CATEGORIAS, type Categoria } from "@/lib/tipos";
import { Botao, Cartao, Subtitulo, Titulo } from "@/components/ui";

type Linha = Record<string, string | number>;
const todos = (sql: string) => db().prepare(sql).all() as unknown as Linha[];

// Lista de todos os perfis de teste (clientes, prestadores, frotistas) com entrada de um clique e o resumo do que cada um fez.
export default async function PerfisTestePage() {
  if (process.env.NODE_ENV === "production") redirect("/");
  const clientes = todos(`SELECT c.id, c.nome, c.cidade, c.premium,
      (SELECT COUNT(*) FROM veiculos v WHERE v.cliente_id = c.id AND v.encerrado = 0) AS carros,
      (SELECT COUNT(*) FROM ordens o WHERE o.cliente_id = c.id) AS os,
      (SELECT COUNT(*) FROM ordens o WHERE o.cliente_id = c.id AND o.status = 'cancelada') AS canceladas,
      (SELECT COUNT(*) FROM anuncios a WHERE a.vendedor_id = c.id) AS anuncios
    FROM clientes c WHERE c.nome <> 'Conta excluída' ORDER BY c.id`);
  const prestadores = todos(`SELECT p.id, p.nome, p.categoria, p.cidade,
      (SELECT COUNT(*) FROM ordens o WHERE o.prestador_id = p.id) AS os,
      (SELECT COUNT(*) FROM estoque e WHERE e.prestador_id = p.id) AS estoque,
      (SELECT COUNT(*) FROM pecas x WHERE x.autopeca_id = p.id) AS pecas
    FROM prestadores p ORDER BY p.id`);
  const funcs = todos("SELECT id, prestador_id, nome, funcao, ativo FROM funcionarios ORDER BY id");
  const frotas = todos(`SELECT u.id, u.nome, u.papel, f.nome AS empresa, f.tipo FROM usuarios_frota u JOIN frotistas f ON f.id = u.frotista_id WHERE u.ativo = 1 ORDER BY f.id, u.id`);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Titulo sub="Só aparece em teste. Um clique entra no perfil; dentro dele, veja Histórico, OS, Estoque, Financeiro etc.">Perfis de teste</Titulo>
      <p className="mb-4 text-sm"><Link href="/" className="font-semibold text-primaria hover:underline">← Voltar à tela de entrada</Link></p>

      <Cartao className="mb-6">
        <Subtitulo>Administrador do app</Subtitulo>
        <form action={entrarComoAdmin}><Botao>Entrar como administrador</Botao></form>
      </Cartao>

      <Cartao className="mb-6">
        <Subtitulo>Prestadores ({prestadores.length})</Subtitulo>
        <ul className="divide-y divide-borda text-sm">
          {prestadores.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <b>{p.nome}</b> <span className="text-texto-suave">· {CATEGORIAS[p.categoria as Categoria] ?? p.categoria} · {p.cidade}</span>
                <span className="block text-xs text-texto-suave">{p.os} ordens de serviço{Number(p.estoque) > 0 ? ` · ${p.estoque} itens no estoque` : ""}{Number(p.pecas) > 0 ? ` · ${p.pecas} peças no catálogo` : ""}</span>
                {funcs.filter((f) => f.prestador_id === p.id).map((f) => (
                  <form key={f.id} action={entrarPerfilTeste} className="mt-1 inline-block pr-2">
                    <input type="hidden" name="perfil" value="prestador" /><input type="hidden" name="id" value={p.id} /><input type="hidden" name="funcionario" value={f.id} />
                    <button className="text-xs text-primaria hover:underline">entrar como funcionário {f.nome} ({f.funcao}){f.ativo ? "" : " — desativado"}</button>
                  </form>
                ))}
              </span>
              <form action={entrarPerfilTeste}><input type="hidden" name="perfil" value="prestador" /><input type="hidden" name="id" value={p.id} /><Botao variante="secundario">Entrar (dono)</Botao></form>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao className="mb-6">
        <Subtitulo>Clientes ({clientes.length})</Subtitulo>
        <ul className="divide-y divide-borda text-sm">
          {clientes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <b>{c.nome}</b> {c.premium ? <span className="text-xs font-bold text-primaria">PREMIUM</span> : null} <span className="text-texto-suave">· {c.cidade}</span>
                <span className="block text-xs text-texto-suave">{c.carros} carros · {c.os} ordens de serviço ({c.canceladas} canceladas){Number(c.anuncios) > 0 ? ` · ${c.anuncios} anúncios` : ""}</span>
              </span>
              <form action={entrarPerfilTeste}><input type="hidden" name="perfil" value="cliente" /><input type="hidden" name="id" value={c.id} /><Botao variante="secundario">Entrar</Botao></form>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao>
        <Subtitulo>Frotas, locadora e Polícia Militar ({frotas.length} usuários)</Subtitulo>
        <ul className="divide-y divide-borda text-sm">
          {frotas.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><b>{u.nome}</b> <span className="text-texto-suave">· {u.papel} · {u.empresa}</span></span>
              <form action={entrarPerfilTeste}><input type="hidden" name="perfil" value="frota" /><input type="hidden" name="id" value={u.id} /><Botao variante="secundario">Entrar</Botao></form>
            </li>
          ))}
        </ul>
      </Cartao>
    </main>
  );
}
