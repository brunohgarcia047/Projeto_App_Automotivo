import { redirect } from "next/navigation";

// A busca antiga virou a lupa com IA (seção 4). Mantém os links antigos funcionando.
export default async function PrestadoresPage(props: PageProps<"/cliente/prestadores">) {
  const sp = await props.searchParams;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") p.set(k === "ordem" ? "ordem" : k, v);
  const q = p.toString();
  redirect(`/cliente/buscar${q ? `?${q}` : ""}`);
}
