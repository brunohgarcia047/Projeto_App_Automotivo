import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import { obterConfig } from "@/lib/db";
import "./globals.css";
import BalaoSacServidor from "@/components/BalaoSacServidor";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["400", "500", "600", "700", "900"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const cfg = obterConfig();
  return {
    title: `${cfg.nome_app} - ${cfg.slogan}`,
    description: "Protótipo da plataforma de serviços e manutenção automotiva",
  };
}

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: LayoutProps<"/">) {
  const cfg = obterConfig();
  const fonte = cfg.fonte === "inter" ? "var(--font-inter)" : cfg.fonte === "sistema" ? "system-ui" : "var(--font-montserrat)";
  const estilo = {
    "--cor-fundo": cfg.cor_fundo,
    "--cor-superficie": cfg.cor_superficie,
    "--cor-superficie-2": cfg.cor_superficie_2,
    "--cor-borda": cfg.cor_borda,
    "--cor-texto": cfg.cor_texto,
    "--cor-texto-suave": cfg.cor_texto_suave,
    "--cor-primaria": cfg.cor_primaria,
    "--cor-primaria-escura": cfg.cor_primaria_escura,
    "--cor-primaria-texto": cfg.cor_primaria_texto,
    "--cor-destaque": cfg.cor_destaque,
    "--cor-destaque-2": cfg.cor_destaque_2,
    "--fonte-app": fonte,
    colorScheme: luminosidade(cfg.cor_fundo) > 0.5 ? "light" : "dark",
  } as React.CSSProperties;
  return (
    <html lang="pt-BR" className={`${montserrat.variable} ${inter.variable} h-full antialiased`} style={estilo}>
      <body className="min-h-full flex flex-col bg-fundo text-texto">{children}<BalaoSacServidor /></body>
    </html>
  );
}

function luminosidade(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return 0;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
