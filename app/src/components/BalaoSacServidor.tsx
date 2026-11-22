import BalaoSac from "./BalaoSac";
import { obterConfig } from "@/lib/db";
import { conversasDe, naoLidasDe, quemFala } from "@/lib/sac";

// Busca no servidor quem está falando (conta ou aparelho) e as conversas dessa pessoa, com as respostas do administrador.
export default async function BalaoSacServidor() {
  const q = await quemFala();
  return <BalaoSac nomeLogado={q.nome} conversas={conversasDe(q)} naoLidas={naoLidasDe(q)} nomeApp={obterConfig().nome_app} />;
}
