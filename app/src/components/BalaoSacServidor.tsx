import BalaoSac from "./BalaoSac";
import { obterConfig } from "@/lib/db";
import { conversasDe, naoLidasDe, quemEstaLogado } from "@/lib/sac";

// Busca no servidor quem está logado e as últimas mensagens dele (com as respostas do administrador).
// O número de WhatsApp é opcional: vem de SAC_WHATSAPP em app/.env.local.
export default async function BalaoSacServidor() {
  const q = await quemEstaLogado();
  return <BalaoSac nomeLogado={q?.nome ?? null} whatsapp={process.env.SAC_WHATSAPP?.trim() || null} conversas={conversasDe(q)} naoLidas={naoLidasDe(q)} nomeApp={obterConfig().nome_app} />;
}
