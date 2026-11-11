// Cálculo de insulfilm (seção 25 do adendo v8).
// Preço = área (m²) x preço da película por m² + mão de obra (tempo padrão por porte x valor/hora).
// Tudo é configuração; os valores são estimativas de protótipo.
import type { Porte } from "./tipos";

export type AreaInsulfilm = "laterais" | "traseiro" | "parabrisa_faixa" | "parabrisa_inteiro" | "teto_solar";

export interface ConfigArea {
  nome: string;
  m2: Record<Porte, number>;
  horas: Record<Porte, number>;
  transparenciaMinima: number; // % permitido por lei (Resolução CONTRAN 254)
  aviso: string;
}

const porPorte = (c: number, h: number, s: number, u: number, p: number, v: number): Record<Porte, number> => ({
  compacto: c,
  hatch: h,
  sedan: s,
  suv: u,
  picape: p,
  van: v,
});

export const AREAS_INSULFILM: Record<AreaInsulfilm, ConfigArea> = {
  laterais: {
    nome: "Vidros laterais",
    m2: porPorte(1.2, 1.4, 1.6, 1.9, 1.7, 2.4),
    horas: porPorte(1.0, 1.0, 1.5, 1.5, 1.5, 2.0),
    transparenciaMinima: 70,
    aviso: "Laterais dianteiros: mínimo 70% de transparência. Traseiros: mínimo 28%.",
  },
  traseiro: {
    nome: "Vidro traseiro (vigia)",
    m2: porPorte(0.6, 0.7, 0.8, 1.0, 0.7, 1.2),
    horas: porPorte(0.5, 0.5, 0.5, 1.0, 0.5, 1.0),
    transparenciaMinima: 28,
    aviso: "Vigia: mínimo 28% de transparência.",
  },
  parabrisa_faixa: {
    nome: "Para-brisa (faixa superior)",
    m2: porPorte(0.15, 0.15, 0.18, 0.2, 0.2, 0.25),
    horas: porPorte(0.5, 0.5, 0.5, 0.5, 0.5, 0.5),
    transparenciaMinima: 75,
    aviso: "Para-brisa: mínimo 75% de transparência; faixa só na parte superior.",
  },
  parabrisa_inteiro: {
    nome: "Para-brisa inteiro",
    m2: porPorte(0.9, 1.0, 1.1, 1.3, 1.2, 1.5),
    horas: porPorte(1.0, 1.0, 1.0, 1.5, 1.5, 1.5),
    transparenciaMinima: 75,
    aviso: "Para-brisa inteiro: mínimo 75% de transparência (película praticamente incolor).",
  },
  teto_solar: {
    nome: "Teto solar",
    m2: porPorte(0.3, 0.3, 0.4, 0.6, 0.4, 0.5),
    horas: porPorte(0.5, 0.5, 0.5, 1.0, 0.5, 0.5),
    transparenciaMinima: 0,
    aviso: "Teto solar: sem exigência legal de transparência.",
  },
};

export interface Pelicula {
  id: string;
  nome: string;
  transparencia: number; // %
  precoM2: number;
  garantiaMeses: number;
}

export const PELICULAS: Pelicula[] = [
  { id: "g75", nome: "Incolor 75% (para-brisa)", transparencia: 75, precoM2: 180, garantiaMeses: 60 },
  { id: "g70", nome: "Clara 70%", transparencia: 70, precoM2: 120, garantiaMeses: 36 },
  { id: "g50", nome: "Média 50%", transparencia: 50, precoM2: 110, garantiaMeses: 36 },
  { id: "g35", nome: "Escura 35%", transparencia: 35, precoM2: 100, garantiaMeses: 24 },
  { id: "g20", nome: "Muito escura 20%", transparencia: 20, precoM2: 95, garantiaMeses: 24 },
  { id: "ceramica", nome: "Cerâmica 70% (alta proteção térmica)", transparencia: 70, precoM2: 320, garantiaMeses: 120 },
];

export interface ItemInsulfilm {
  area: AreaInsulfilm;
  nomeArea: string;
  m2: number;
  horas: number;
  material: number;
  legal: boolean;
  aviso: string;
}

export function calcularInsulfilm(porte: Porte, areas: AreaInsulfilm[], peliculaId: string): {
  pelicula: Pelicula;
  itens: ItemInsulfilm[];
  horas: number;
  material: number;
} {
  const pelicula = PELICULAS.find((p) => p.id === peliculaId) ?? PELICULAS[1];
  const itens = areas.map((a) => {
    const cfg = AREAS_INSULFILM[a];
    const m2 = cfg.m2[porte];
    return {
      area: a,
      nomeArea: cfg.nome,
      m2,
      horas: cfg.horas[porte],
      material: Math.round(m2 * pelicula.precoM2 * 100) / 100,
      legal: pelicula.transparencia >= cfg.transparenciaMinima,
      aviso: cfg.aviso,
    };
  });
  return {
    pelicula,
    itens,
    horas: itens.reduce((s, i) => s + i.horas, 0),
    material: itens.reduce((s, i) => s + i.material, 0),
  };
}
