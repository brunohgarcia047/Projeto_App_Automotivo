// Tipos centrais do domínio. Mantidos simples para o protótipo.

export type Perfil = "cliente" | "prestador" | "admin";

export type Categoria =
  | "oficina"
  | "lavacao"
  | "guincho"
  | "pneus"
  | "eletrica"
  | "som_insulfilm"
  | "autopeca";

export const CATEGORIAS: Record<Categoria, string> = {
  oficina: "Oficina mecânica",
  lavacao: "Lavação e estética",
  guincho: "Guincho",
  pneus: "Pneus e alinhamento",
  eletrica: "Auto elétrica",
  som_insulfilm: "Som e insulfilm",
  autopeca: "Autopeças",
};

export type StatusOS =
  | "solicitada"
  | "confirmada"
  | "recusada"
  | "orcamento_enviado"
  | "orcamento_aprovado"
  | "orcamento_recusado"
  | "em_andamento"
  | "concluida"
  | "cancelada";

export const STATUS_LABEL: Record<StatusOS, string> = {
  solicitada: "Aguardando confirmação",
  confirmada: "Confirmada",
  recusada: "Recusada",
  orcamento_enviado: "Orçamento enviado",
  orcamento_aprovado: "Orçamento aprovado",
  orcamento_recusado: "Orçamento recusado",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export type OrigemKm = "cliente_foto" | "estimativa" | "prestador" | "vistoria";

export const ORIGEM_KM_LABEL: Record<OrigemKm, string> = {
  cliente_foto: "Foto do painel (cliente)",
  estimativa: "Estimativa automática",
  prestador: "Informado pelo prestador",
  vistoria: "Vistoria",
};

export type GrupoItem = "defeito" | "recomendado" | "opcional";

export const GRUPO_LABEL: Record<GrupoItem, string> = {
  defeito: "Defeito constatado",
  recomendado: "Recomendado trocar junto",
  opcional: "Opcional",
};

export type MotivoRecusa = "sem_horario" | "orcamento_inconsistente" | "nao_faz";

export const MOTIVO_RECUSA_LABEL: Record<MotivoRecusa, string> = {
  sem_horario: "Sem horário disponível",
  orcamento_inconsistente: "Orçamento inconsistente",
  nao_faz: "Não faz esse serviço",
};

export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  lat: number;
  lng: number;
  premium: number;
  criado_em: string;
}

export interface Veiculo {
  id: number;
  cliente_id: number;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  km_atual: number;
  criado_em: string;
}

export interface RegistroKm {
  id: number;
  veiculo_id: number;
  km: number;
  origem: OrigemKm;
  data: string;
}

export interface Vistoria {
  id: number;
  veiculo_id: number;
  tipo: "inicial" | "entrada" | "saida";
  os_id: number | null;
  checklist: string; // JSON
  observacoes: string;
  data: string;
}

export interface Prestador {
  id: number;
  nome: string;
  categoria: Categoria;
  cidade: string;
  lat: number;
  lng: number;
  valor_hora: number;
  patrocinado: number;
  novo: number;
  descricao: string;
  especialidades: string; // JSON array de strings
  tempo_resposta_min: number;
  criado_em: string;
}

export interface Servico {
  id: number;
  categoria: Categoria;
  nome: string;
  tempo_padrao_h: number;
  descricao_padrao: string;
  intervalo_km: number | null;
  intervalo_meses: number | null;
}

export interface Peca {
  id: number;
  nome: string;
  preco: number;
}

export interface OrdemServico {
  id: number;
  cliente_id: number;
  veiculo_id: number;
  prestador_id: number;
  servico_id: number | null;
  tipo: "preventiva" | "corretiva";
  status: StatusOS;
  descricao: string;
  data_agendada: string;
  origem: "app" | "qr";
  motivo_recusa: MotivoRecusa | null;
  observacao_prestador: string;
  criado_em: string;
  atualizado_em: string;
  confirmado_em: string | null;
}

export interface ItemOrcamento {
  id: number;
  os_id: number;
  tipo: "peca" | "mao_de_obra";
  descricao: string;
  grupo: GrupoItem;
  quantidade: number;
  valor_unit: number;
  horas: number;
  explicacao_padrao: string;
  explicacao_mecanico: string;
}

export interface Avaliacao {
  id: number;
  os_id: number;
  prestador_id: number;
  cliente_id: number;
  nota: number;
  comentario: string;
  data: string;
}
