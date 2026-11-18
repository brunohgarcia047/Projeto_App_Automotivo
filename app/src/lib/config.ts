// Regras, taxas e aparência configuráveis pela tela do administrador (seção 10).
// Os valores vivem na tabela `config`; aqui ficam os padrões e os tipos.

export const CONFIG_PADRAO = {
  // Regras e taxas
  margem_peca_oficina: "0.30",
  taxa_app_cliente: "0.10",
  taxa_app_indicacao: "0.05",
  horas_diagnostico: "2",
  tolerancia_atraso_dias: "2",
  preco_premium_mes: "20",
  guincho_saida: "120",
  guincho_por_km: "6",
  guincho_adicional_noite: "0.25",
  guincho_adicional_fim_semana: "0.20",
  guincho_teto_dinamico: "1.5",
  limite_anuncios_gratis_garagem: "10",
  min_avaliacoes_patrocinio: "3",
  horas_exclusivas_premium: "4",
  // Pesos do ranking
  peso_avaliacao: "50",
  peso_proximidade: "20",
  peso_tempo_resposta: "15",
  peso_aceitacao: "10",
  peso_preco: "5",
  penalidade_atraso: "5",
  // Aparência (seção 5)
  nome_app: "AutoApp",
  slogan: "Seu carro em boas mãos",
  cor_fundo: "#f4f5f7",
  cor_superficie: "#ffffff",
  cor_superficie_2: "#f1f3f6",
  cor_borda: "#e5e7eb",
  cor_texto: "#111318",
  cor_texto_suave: "#5b6270",
  cor_primaria: "#e11d2e",
  cor_primaria_escura: "#b91422",
  cor_primaria_texto: "#ffffff",
  cor_destaque: "#16a34a",
  cor_destaque_2: "#111318",
  fonte: "inter",
  banner_titulo: "Troca de óleo com 15% off nesta semana",
  banner_texto: "Promoções dos parceiros aparecem aqui. Premium vê primeiro.",
};

export type ChaveConfig = keyof typeof CONFIG_PADRAO;

export const GRUPOS_CONFIG: { titulo: string; chaves: [ChaveConfig, string, string][] }[] = [
  {
    titulo: "Comissões e regras da OS",
    chaves: [
      ["taxa_app_cliente", "Taxa do app para cliente vindo do app", "fração (0.10 = 10%)"],
      ["taxa_app_indicacao", "Taxa do app para cliente trazido pela oficina", "fração (0.05 = 5%)"],
      ["margem_peca_oficina", "Margem da oficina sobre a peça", "fração (0.30 = 30%)"],
      ["horas_diagnostico", "Horas cobradas quando o cliente recusa orçamento corretivo", "horas"],
      ["tolerancia_atraso_dias", "Tolerância sobre o prazo da oficina", "dias"],
      ["horas_exclusivas_premium", "Horas em que a promoção fica só para Premium", "horas"],
      ["min_avaliacoes_patrocinio", "Mínimo de avaliações para patrocinar", "quantidade"],
    ],
  },
  {
    titulo: "Premium e anúncios",
    chaves: [
      ["preco_premium_mes", "Preço do Premium por mês", "R$"],
      ["limite_anuncios_gratis_garagem", "Anúncios grátis por mês para garagens", "quantidade"],
    ],
  },
  {
    titulo: "Guincho (tarifa tabelada)",
    chaves: [
      ["guincho_saida", "Valor de saída", "R$"],
      ["guincho_por_km", "Valor por km", "R$"],
      ["guincho_adicional_noite", "Adicional noturno (22h às 6h)", "fração"],
      ["guincho_adicional_fim_semana", "Adicional fim de semana e feriado", "fração"],
      ["guincho_teto_dinamico", "Teto da tarifa dinâmica", "multiplicador"],
    ],
  },
  {
    titulo: "Pesos do ranking (o prestador nunca vê)",
    chaves: [
      ["peso_avaliacao", "Avaliação", "pontos"],
      ["peso_proximidade", "Proximidade", "pontos"],
      ["peso_tempo_resposta", "Tempo de resposta", "pontos"],
      ["peso_aceitacao", "Aceitação de OS", "pontos"],
      ["peso_preco", "Orçamento", "pontos"],
      ["penalidade_atraso", "Desconto por entrega atrasada", "pontos"],
    ],
  },
];

export const FONTES: Record<string, string> = {
  montserrat: "Montserrat (padrão do app)",
  inter: "Inter",
  sistema: "Fonte do sistema",
};

export const TEMAS_PRONTOS: Record<string, { nome: string; valores: Partial<Record<ChaveConfig, string>> }> = {
  autoflow: {
    nome: "Corporativo claro (vermelho e preto)",
    valores: { cor_fundo: "#f4f5f7", cor_superficie: "#ffffff", cor_superficie_2: "#f1f3f6", cor_borda: "#e5e7eb", cor_texto: "#111318", cor_texto_suave: "#5b6270", cor_primaria: "#e11d2e", cor_primaria_escura: "#b91422", cor_primaria_texto: "#ffffff", cor_destaque: "#16a34a", cor_destaque_2: "#111318" },
  },
  senna: {
    nome: "Racing escuro (amarelo, verde, azul)",
    valores: {
      cor_fundo: "#0f1115", cor_superficie: "#171a21", cor_superficie_2: "#1f232c", cor_borda: "#2a2f3a",
      cor_texto: "#f3f4f6", cor_texto_suave: "#a1a7b3", cor_primaria: "#ffd400", cor_primaria_escura: "#e6bf00",
      cor_primaria_texto: "#111111", cor_destaque: "#16a34a", cor_destaque_2: "#2563eb",
    },
  },
  claro: {
    nome: "Claro (azul)",
    valores: {
      cor_fundo: "#fafafa", cor_superficie: "#ffffff", cor_superficie_2: "#f4f4f5", cor_borda: "#e4e4e7",
      cor_texto: "#18181b", cor_texto_suave: "#71717a", cor_primaria: "#2563eb", cor_primaria_escura: "#1d4ed8",
      cor_primaria_texto: "#ffffff", cor_destaque: "#059669", cor_destaque_2: "#2563eb",
    },
  },
  verde: {
    nome: "Escuro verde",
    valores: {
      cor_fundo: "#0b1210", cor_superficie: "#121c18", cor_superficie_2: "#19251f", cor_borda: "#24332c",
      cor_texto: "#eef2ef", cor_texto_suave: "#9fb0a6", cor_primaria: "#22c55e", cor_primaria_escura: "#16a34a",
      cor_primaria_texto: "#06130b", cor_destaque: "#ffd400", cor_destaque_2: "#38bdf8",
    },
  },
};
