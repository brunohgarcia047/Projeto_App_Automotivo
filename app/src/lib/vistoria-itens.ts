// Itens do checklist de vistoria: uma lista só, usada por todas as telas.
// A vistoria de OS (oficina, lavação, auto elétrica, pneus, lataria...) usa os itens base.
// A vistoria de frota (frotista, policial, aluguel) usa os mesmos e acrescenta o item de pneus.
export type ItemVistoria = [chave: string, rotulo: string];

const BASE: ItemVistoria[] = [
  ["frente_ok", "Frente sem avarias"],
  ["tras_ok", "Traseira sem avarias"],
  ["lado_esq_ok", "Lado esquerdo sem avarias"],
  ["lado_dir_ok", "Lado direito sem avarias"],
  ["interior_ok", "Interior sem danos"],
  ["painel_ok", "Painel fotografado (km e luzes)"],
];

const PNEUS: ItemVistoria = ["pneus_ok", "Pneus em bom estado"];

export const ITENS_VISTORIA: ItemVistoria[] = BASE;

// Mesma lista com os pneus antes do interior (ordem de ronda do veículo).
export const ITENS_VISTORIA_FROTA: ItemVistoria[] = [...BASE.slice(0, 4), PNEUS, ...BASE.slice(4)];
