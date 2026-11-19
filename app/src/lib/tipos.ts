// Tipos centrais do domínio. Mantidos simples para o protótipo.

export type Perfil = "cliente" | "prestador" | "admin" | "frota" | "policial" | "proprietario";

export type Categoria =
  | "oficina"
  | "lavacao"
  | "guincho"
  | "pneus"
  | "eletrica"
  | "ar_condicionado"
  | "som_insulfilm"
  | "lataria"
  | "posto"
  | "despachante"
  | "vistoria"
  | "autopeca"
  | "outros";

export const CATEGORIAS: Record<Categoria, string> = {
  oficina: "Oficina mecânica",
  lavacao: "Lavação e estética",
  guincho: "Guincho e emergência",
  pneus: "Pneus e alinhamento",
  eletrica: "Auto elétrica",
  ar_condicionado: "Ar-condicionado",
  som_insulfilm: "Som e insulfilm",
  lataria: "Lataria e pintura",
  posto: "Postos e eletropostos",
  despachante: "Despachante",
  vistoria: "Empresa de vistoria",
  autopeca: "Autopeças",
  outros: "Outros",
};

// Categorias que seguem o fluxo da oficina (seção 6: a oficina é o modelo base).
export const CATEGORIAS_FLUXO_OFICINA: Categoria[] = ["oficina", "eletrica", "ar_condicionado", "pneus", "som_insulfilm", "lataria"];

// Categorias que aparecem juntas na busca (sobreposição).
export const CATEGORIAS_RELACIONADAS: Partial<Record<Categoria, Categoria[]>> = {
  eletrica: ["som_insulfilm", "ar_condicionado"],
  som_insulfilm: ["eletrica"],
  ar_condicionado: ["eletrica"],
};

// Abas do painel do prestador por categoria (seção 7: cada categoria liga ou desliga abas).
export const ABAS_PRESTADOR: Record<string, string[]> = {
  padrao: ["painel", "agenda", "historico", "financeiro", "funcionarios", "avaliacoes", "promocoes", "parceiros", "outros"],
  estoque: ["oficina", "eletrica", "ar_condicionado", "pneus", "som_insulfilm", "lataria", "lavacao", "autopeca"],
  compras: ["oficina", "eletrica", "ar_condicionado", "pneus", "som_insulfilm", "lataria"],
  chamadas: ["lataria"],
  laudos: ["vistoria"],
  posto: ["posto"],
};

// ---------- Linhas de peça (seção 6.3) ----------
export type LinhaPeca = "original" | "primeira" | "economica" | "usada";

export const LINHAS_PECA: Record<LinhaPeca, { nome: string; explicacao: string }> = {
  original: { nome: "Original da montadora", explicacao: "A mesma peça que sai de fábrica. Maior preço e maior garantia." },
  primeira: { nome: "Primeira linha", explicacao: "Marcas reconhecidas (ex.: Bosch). Qualidade equivalente, preço menor." },
  economica: { nome: "Genérica / econômica", explicacao: "Marcas genéricas. Menor preço e garantia mais curta." },
  usada: { nome: "Peça usada", explicacao: "De desmontagem, com rastreabilidade. Menor preço, garantia limitada." },
};

export const LINHA_PADRAO: LinhaPeca = "primeira";

// ---------- Porte do veículo ----------
export type Porte = "compacto" | "hatch" | "sedan" | "suv" | "picape" | "van";

export const PORTES: Record<Porte, string> = {
  compacto: "Compacto",
  hatch: "Hatch",
  sedan: "Sedã",
  suv: "SUV",
  picape: "Picape",
  van: "Van / utilitário",
};

// ---------- Status da OS (seção 6.2) ----------
export type StatusOS =
  | "solicitada"
  | "confirmada"
  | "recusada"
  | "orcamento_enviado"
  | "orcamento_aprovado"
  | "orcamento_recusado"
  | "em_andamento"
  | "retificacao_pendente"
  | "pronta"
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
  pronta: "Pronta: aguardando aceite da saída",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export type TipoOS = "preventiva" | "corretiva" | "avaliacao_presencial" | "leilao" | "emergencia" | "garantia" | "promocao";

export const TIPO_OS_LABEL: Record<TipoOS, string> = {
  preventiva: "Catálogo",
  corretiva: "Corretiva",
  avaliacao_presencial: "Avaliação presencial",
  leilao: "Leilão reverso",
  emergencia: "Emergência",
  garantia: "Garantia",
  promocao: "Promoção",
};

export type PagamentoStatus = "nenhum" | "retido" | "liberado" | "estornado";

export const PAGAMENTO_LABEL: Record<PagamentoStatus, string> = {
  nenhum: "Nenhum pagamento feito",
  retido: "Pagamento retido no gateway",
  liberado: "Pagamento liberado ao prestador",
  estornado: "Valor devolvido ao cliente",
};

export type SaidaStatus = "pendente" | "aprovada" | "avaria";

export type OrigemKm = "cliente_foto" | "cliente_digitado" | "estimativa" | "prestador" | "vistoria";

export const ORIGEM_KM_LABEL: Record<OrigemKm, string> = {
  cliente_foto: "Foto do painel (cliente)",
  cliente_digitado: "Digitado pelo cliente",
  estimativa: "Estimativa automática por média",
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
  sem_horario: "Sem horário disponível (penaliza só se a agenda aparecia livre)",
  orcamento_inconsistente: "Orçamento inconsistente (exige justificativa)",
  nao_faz: "Não faz esse serviço (remove esse tipo de pedido, reversível)",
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

// ---------- Emergência (seção 4) ----------
export type TipoEmergencia = "guincho" | "pane_seca" | "bateria" | "pneu" | "chaveiro" | "mecanico_movel";

export const EMERGENCIAS: Record<TipoEmergencia, { nome: string; categoria: Categoria; especialidade: string; descricao: string }> = {
  guincho: { nome: "Guincho", categoria: "guincho", especialidade: "Plataforma", descricao: "Reboque até a oficina ou até sua casa." },
  pane_seca: { nome: "Pane seca", categoria: "guincho", especialidade: "Pane seca", descricao: "Combustível de emergência no local." },
  bateria: { nome: "Recarga de bateria", categoria: "eletrica", especialidade: "Bateria", descricao: "Partida auxiliar ou troca no local." },
  pneu: { nome: "Troca de pneu no local", categoria: "guincho", especialidade: "Pneu", descricao: "Troca pelo estepe ou reparo no local." },
  chaveiro: { nome: "Chaveiro", categoria: "guincho", especialidade: "Chaveiro", descricao: "Abertura e cópia de chave." },
  mecanico_movel: { nome: "Mecânico até você", categoria: "oficina", especialidade: "Atendimento móvel", descricao: "Diagnóstico e reparo simples no local." },
};

// ---------- Promoções e patrocínio (seções 3 e 7.9) ----------
export type TipoCampanha = "promocao" | "topo_lista" | "faixa_home";

export const TIPO_CAMPANHA_LABEL: Record<TipoCampanha, string> = {
  promocao: "Promoção rápida (lote limitado)",
  topo_lista: "Patrocínio: topo da lista",
  faixa_home: "Patrocínio: faixa da Home",
};

export type StatusCampanha = "pendente" | "aprovada" | "recusada" | "encerrada";

// ---------- Venda de veículos (seção 9) ----------
export type ClassificacaoAnuncio = "certificado" | "bom_estado" | "repasse";

export const CLASSIFICACAO_LABEL: Record<ClassificacaoAnuncio, { nome: string; explicacao: string }> = {
  certificado: { nome: "Certificado", explicacao: "Cautelar aprovada com selo verificado, fotos no padrão e histórico de serviços no app." },
  bom_estado: { nome: "Bom estado", explicacao: "Informações declaradas pelo vendedor. Peça a cautelar para subir a Certificado." },
  repasse: { nome: "Oportunidade de repasse", explicacao: "O vendedor marcou os defeitos e o app estima o custo de cada reparo nos parceiros." },
};

export const DEFEITOS_REPASSE: [string, string, number][] = [
  // [chave, nome, custo estimado nos parceiros]
  ["pintura", "Pintura com riscos ou desbotada", 1800],
  ["parachoque", "Para-choque danificado", 900],
  ["pneus", "Pneus gastos (4)", 1700],
  ["freios", "Freios (pastilhas e discos)", 900],
  ["ar_condicionado", "Ar-condicionado não gela", 600],
  ["embreagem", "Embreagem patinando", 1500],
  ["suspensao", "Suspensão com barulho", 1200],
  ["bateria", "Bateria fraca", 550],
  ["vidros", "Vidro ou retrovisor trincado", 700],
  ["interior", "Estofamento danificado", 800],
];

export type TipoLaudo = "cautelar" | "condicionada" | "transferencia";

export const TIPO_LAUDO_LABEL: Record<TipoLaudo, string> = {
  cautelar: "Cautelar",
  condicionada: "Vistoria condicionada (compra)",
  transferencia: "Vistoria de transferência",
};

// ---------- Entidades ----------
export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  documento: string; // CPF ou CNPJ
  cidade: string;
  lat: number;
  lng: number;
  lat_trabalho: number;
  lng_trabalho: number;
  premium: number;
  codigo_indicacao: string;
  indicado_por: number | null;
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
  certificado: number;
  veiculo_frota_id: number | null;
  encerrado: number;
  ref_modelo_id: string | null;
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
  agenda_aberta: number;
  frotista_id: number | null;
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
  nivel: "catalogo" | "pequeno" | null;
  preco_fixo: number; // despachante e serviços de preço tabelado
  palavras: string; // palavras-chave para a busca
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
  prazo_dias: number;
}

export interface OrdemServico {
  id: number;
  cliente_id: number;
  veiculo_id: number;
  prestador_id: number;
  servico_id: number | null;
  funcionario_id: number | null;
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
  cronometro_inicio: string | null;
  cronometro_fim: string | null;
  saida_status: SaidaStatus;
  desconto: number;
  promocao_id: number | null;
  os_original_id: number | null;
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
  retificacao: number;
  justificativa: string;
  prova: string;
}

export interface Avaliacao {
  id: number;
  os_id: number;
  prestador_id: number;
  cliente_id: number;
  nota: number;
  nota_atendimento: number;
  nota_preco: number;
  nota_prazo: number;
  nota_qualidade: number;
  comentario: string;
  resposta_prestador: string;
  contestada: number;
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

export interface Funcionario {
  id: number;
  prestador_id: number;
  nome: string;
  cpf: string;
  celular: string;
  funcao: string;
  ativo: number;
  pode_aprovar_retificacao: number;
  pode_vistoriar: number;
  pode_financeiro: number;
  codigo_convite: string;
  criado_em: string;
}

export interface ItemEstoque {
  id: number;
  prestador_id: number;
  nome: string;
  codigo: string;
  marca: string;
  linha: LinhaPeca | null;
  quantidade: number;
  unidade: string; // un, litro
  custo: number;
  preco_venda: number;
  minimo: number;
  familia: string;
}

export interface MovimentoEstoque {
  id: number;
  item_id: number;
  tipo: "entrada" | "saida" | "ajuste";
  quantidade: number;
  os_id: number | null;
  motivo: string;
  data: string;
}

export interface ContaPagar {
  id: number;
  prestador_id: number;
  descricao: string;
  valor: number;
  vencimento: string;
  pago: number;
}

export interface PedidoCompra {
  id: number;
  prestador_id: number;
  peca_id: number;
  quantidade: number;
  status: "pedido" | "entregue" | "devolvido";
  os_id: number | null;
  criado_em: string;
}

export interface Campanha {
  id: number;
  prestador_id: number;
  tipo: TipoCampanha;
  titulo: string;
  descricao: string;
  servico_id: number | null;
  preco_normal: number;
  preco_promocional: number;
  lote: number;
  vendidos: number;
  horas_exclusivas_premium: number;
  status: StatusCampanha;
  orcamento_diario: number;
  criado_em: string;
  aprovado_em: string | null;
}

export interface Disputa {
  id: number;
  os_id: number;
  tipo: "avaria_saida" | "avaliacao" | "atraso" | "estorno";
  aberta_por: "cliente" | "prestador";
  descricao: string;
  status: "aberta" | "resolvida";
  decisao: string;
  criado_em: string;
}

export interface Posto {
  id: number;
  prestador_id: number;
  gasolina: number;
  etanol: number;
  diesel: number;
  recarga_eletrica: number;
  atualizado_em: string;
}

export interface Laudo {
  id: number;
  veiculo_id: number;
  prestador_id: number;
  tipo: TipoLaudo;
  resultado: "aprovado" | "reprovado" | "pendente";
  checklist: string;
  observacoes: string;
  solicitante_id: number;
  data_agendada: string;
  data: string;
}

export interface Anuncio {
  id: number;
  veiculo_id: number;
  vendedor_id: number;
  preco: number;
  classificacao: ClassificacaoAnuncio;
  defeitos: string; // JSON array de chaves
  descricao: string;
  fotos_padrao: number;
  status: "ativo" | "vendido" | "pausado";
  criado_em: string;
}

export interface Mensagem {
  id: number;
  anuncio_id: number;
  de_cliente_id: number;
  para_cliente_id: number;
  texto: string;
  proposta_valor: number;
  data: string;
}
