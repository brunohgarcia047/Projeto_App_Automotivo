// Recebe as mudanças do editor visual e grava em app/data/edicoes-visuais.json.
// Só funciona no modo de desenvolvimento.
import { writeFileSync, mkdirSync } from "fs";
import path from "path";

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Indisponível", { status: 403 });
  const dados = await req.json();
  const pasta = path.join(process.cwd(), "data");
  mkdirSync(pasta, { recursive: true });
  writeFileSync(path.join(pasta, "edicoes-visuais.json"), JSON.stringify(dados, null, 2), "utf-8");
  return Response.json({ ok: true, total: Array.isArray(dados) ? dados.length : 0 });
}
