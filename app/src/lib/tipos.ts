// Tipos centrais do domínio. Mantidos simples para o protótipo.

export type Perfil = "cliente" | "prestador" | "admin";

export type Categoria =
  | "oficina"
  | "lavacao"
  | "guincho"
  | "pneus"
  | "eletrica"
  | "som_insulfilm"
  | "lataria"
  | "autopeca"
  | "outros";

export const CATEGORIAS: Record<Categoria, string> = {
  oficina: "Oficina mecânica",
  lavacao: "Lavação e estética",
  guincho: "Guincho",
  pneus: "Pneus e alinhamento",
  eletrica: "Auto elétrica",
  som_insulfilm: "Som e insulfilm",
  lataria: "Lataria e pintura",
  autopeca: "Autopeças",
  outros: "Outros",
};

// Categorias que aparecem juntas na busca (seção 27: sobreposição elétrica x som/acessórios).
export const CATEGORIAS_RELACIONADAS: Partial<Record<Categoria, Categoria[]>> = {
  eletrica: ["som_insulfilm"],
  som_insulfilm: ["eletrica"],
};

// ---------- Linhas de peça (seção 29) ----------
export type LinhaPeca = "original" | "primeira" | "economica" | "usada";

export const LINHAS_PECA: Record<LinhaPeca, { nome: string; explicacao: string }> = {
  original: { nome: "Original da montadora", explicacao: "A mesma peça que sai de fábrica. Maior preço e maior garantia." },
  primeira: { nome: "Primeira linha", explicacao: "Marcas reconhecidas (ex.: Bosch). Qualidade equivalente, preço menor." },
  economica: { nome: "Linha econômica", explicacao: "Marcas genéricas. Menor preço e garantia mais curta." },
  usada: { nome: "Peça usada", explicacao: "De desmontagem, com rastreabilidade. Menor preço, garantia limitada." },
};

export const LINHA_PADRAO: LinhaPeca = "primeira";

// ---------- Porte do veículo (seção 25: insulfilm) ----------
export type Porte = "compacto" | "hatch" | "sedan" | "suv" | "picape" | "van";

export const PORTES: Record<Porte, string> = {
  compacto: "Compacto",
  hatch: "Hatch",
  sedan: "Sedã",
  suv: "SUV",
  picape: "Picape",
  van: "Van / utilitário",
};

// ---------- Status da OS (seção 30) ----------
export type StatusOS =
  | "solicitada"
  | "confirmada"
  | "recusada"
  | "orcamento_enviado"
  | "orcamento_aprovado"
  | "orcamento_recusado"
  | "em_andamento"
  | "retificacao_pendente"
  | "concluida"
  | "cancelada";

export const STATUS_LABEL: Record<StatusOS, string> = {
  solicitada: "Aguardando confirmação",
  confirmada: "Confirmada",
  recusada: "Recusada",
  orcamento_enviado: "Orçamento enviado",
  orcamento_aprovado: "Aguardando entrada do veículo",
  orcamento_recusado: "Orçamento recusado",
  em_andamento: "Em andamento",
  retificacao_pendente: "Retificação aguardando cliente",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export type TipoOS = "preventiva" | "corretiva" | "avaliacao_presencial" | "leilao";

export const TIPO_OS_LABEL: Record<TipoOS, string> = {
  preventiva: "Preventiva",
  corretiva: "Corretiva",
  avaliacao_presencial: "Avaliação presencial",
  leilao: "Leilão reverso",
};

export type PagamentoStatus = "nenhum" | "retido" | "liberado" | "estornado";

export const PAGAMENTO_LABEL: Record<PagamentoStatus, string> = {
  nenhum: "Nenhum pagamento feito",
  retido: "Pagamento retido no gateway",
  liberado: "Pagamento liberado à oficina",
  estornado: "Valor devolvido ao cliente",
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

export type TipoVistoria = "inicial" | "chegada_cliente" | "entrada_mecanico" | "saida";

export const TIPO_VISTORIA_LABEL: Record<TipoVistoria, string> = {
  inicial: "Vistoria inicial",
  chegada_cliente: "Chegada (cliente)",
  entrada_mecanico: "Entrada (mecânico)",
  saida: "Saída",
};

export type TipoRetificacao = "correcao_simples" | "diagnostico";

export const TIPO_RETIFICACAO_LABEL: Record<TipoRetificacao, string> = {
  correcao_simples: "Correção simples (peça incompatível, ano/versão errados)",
  diagnostico: "Diagnóstico de verdade (defeito é outro, exige investigação)",
};

export type StatusCategoriaPersonalizada = "em_analise" | "mais_dados" | "aprovado";

export const STATUS_CATEGORIA_LABEL: Record<StatusCategoriaPersonalizada, string> = {
  em_analise: "Em análise",
  mais_dados: "Precisa de mais dados",
  aprovado: "Aprovado",
};

export type TipoPreco = "fixo" | "hora" | "orcamento";

export const TIPO_PRECO_LABEL: Record<TipoPreco, string> = {
  fixo: "Preço fixo",
  hora: "Por hora",
  orcamento: "Sob orçamento",
};

// ---------- Entidades ----------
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
  porte: Porte;
  km_atual: number;
  documento_conferido: number;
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
  tipo: TipoVistoria;
  os_id: number | null;
  autor: "cliente" | "prestador";
  checklist: string; // JSON
  observacoes: string;
  data: string;
}

export interface Prestador {
  id: number;
  nome: string;
  categoria: Categoria;
  cidade: string;
  telefone: string;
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
  nivel: "catalogo" | "pequeno" | null; // lataria: pequeno reparo tabelado
}

export interface ServicoPeca {
  id: number;
  servico_id: number;
  familia: string;
  quantidade: number;
}

export interface Peca {
  id: number;
  autopeca_id: number;
  familia: string;
  linha: LinhaPeca;
  marca: string;
  codigo: string;
  preco: number;
  garantia_meses: number;
  estoque: number;
  seguranca: number;
}

export interface OrdemServico {
  id: number;
  cliente_id: number;
  veiculo_id: number;
  prestador_id: number;
  servico_id: number | null;
  tipo: TipoOS;
  status: StatusOS;
  descricao: string;
  data_agendada: string;
  origem: "app" | "qr";
  linha_peca: LinhaPeca;
  motivo_recusa: MotivoRecusa | null;
  observacao_prestador: string;
  pagamento: PagamentoStatus;
  entrada_em: string | null;
  prazo_entrega: string;
  criado_em: string;
  atualizado_em: string;
  confirmado_em: string | null;
}

export interface ItemOrcamento {
  id: number;
  os_id: number;
  tipo: "peca" | "mao_de_obra" | "valor_fechado";
  descricao: string;
  grupo: GrupoItem;
  quantidade: number;
  valor_unit: number;
  horas: number;
  explicacao_padrao: string;
  explicacao_mecanico: string;
  peca_id: number | null;
  familia: string;
  linha: LinhaPeca | null;
  garantia_meses: number;
  seguranca: number;
  encomendada: number;
  retificacao: number; // 1 = item adicionado em retificação ainda não aprovada
  justificativa: string;
  prova: string;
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

export interface Chamada {
  id: number;
  cliente_id: number;
  veiculo_id: number;
  descricao: string;
  fotos_externas: number;
  fotos_internas: number;
  video: number;
  status: "aberta" | "fechada" | "cancelada";
  os_id: number | null;
  criado_em: string;
}

export interface Proposta {
  id: number;
  chamada_id: number;
  prestador_id: number;
  valor_min: number;
  valor_max: number;
  prazo_dias: number;
  observacao: string;
  criado_em: string;
}

export interface CategoriaPersonalizada {
  id: number;
  prestador_id: number;
  nome: string;
  descricao: string;
  regulada: number;
  licenca_informada: number;
  atende_domicilio: number;
  status: StatusCategoriaPersonalizada;
  resposta_admin: string;
  criado_em: string;
  atualizado_em: string;
}

export interface ServicoPersonalizado {
  id: number;
  categoria_id: number;
  nome: string;
  tipo_preco: TipoPreco;
  preco: number;
  incluido: string;
  tempo_medio_h: number;
  area_atendimento: string;
  garantia: string;
}
