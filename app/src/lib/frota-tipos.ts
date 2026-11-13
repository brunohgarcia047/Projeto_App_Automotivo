// Tipos e regras do Módulo de Frotas. Um único módulo genérico: o tipo de empresa liga ou desliga funções.

export type TipoFrotista = "locadora" | "orgao_publico" | "empresa";

export const TIPO_FROTISTA_LABEL: Record<TipoFrotista, string> = {
  locadora: "Locadora",
  orgao_publico: "Órgão público",
  empresa: "Empresa com frota",
};

export type PapelFrota = "admin" | "mecanico" | "comando";

export const PAPEL_LABEL: Record<PapelFrota, string> = {
  admin: "Administrador",
  mecanico: "Mecânico",
  comando: "Comando (só consulta)",
};

// ---------- Módulos (ligam e desligam por tipo; o admin do app pode mudar por frotista) ----------
export const MODULOS: Record<string, { nome: string; descricao: string }> = {
  inventario: { nome: "Inventário de veículos", descricao: "Veículos, status único, prontuário e custo total." },
  vinculos: { nome: "Vínculos e busca por placa", descricao: "Quem estava com o veículo, com documentos prontos para baixar." },
  vistorias: { nome: "Vistorias de retirada e devolução", descricao: "Vistorias lado a lado com concordância e contestação." },
  km: { nome: "Km e previsões", descricao: "Média de km por dia e avisos de manutenção preventiva." },
  parceiros: { nome: "Parceiros do frotista", descricao: "Oficinas, latoaria, lavação e outros vinculados ou convidados." },
  oficina_propria: { nome: "Minha oficina", descricao: "Oficina própria com estoque e pedidos de peças." },
  fila_mecanico: { nome: "Fila do mecânico", descricao: "Cartões de trabalho com Iniciado e Concluído (com foto)." },
  financeiro: { nome: "Financeiro do frotista", descricao: "Custos por veículo, pedidos de peças e valores." },
  locacao: { nome: "Locação", descricao: "Contratos, pagamento semanal, limite de km, proprietários e devolução." },
  lavacao: { nome: "Lavação na devolução", descricao: "Lavar aqui ou enviar ao parceiro após a devolução." },
  turno: { nome: "Retirada por turno (QR code e PANE)", descricao: "Viatura por turno, policial e botão PANE." },
  preventiva_antecipada: { nome: "Preventiva antecipada", descricao: "Data do pedido = data do km previsto menos prazo de liberação." },
  comando: { nome: "Painel do comando", descricao: "Consulta: números, tempo parado, previsão anual e policiais." },
};

export const MODULOS_PADRAO: Record<TipoFrotista, string[]> = {
  locadora: ["inventario", "vinculos", "vistorias", "km", "parceiros", "oficina_propria", "fila_mecanico", "financeiro", "locacao", "lavacao"],
  orgao_publico: ["inventario", "vinculos", "vistorias", "km", "parceiros", "oficina_propria", "fila_mecanico", "turno", "preventiva_antecipada", "comando"],
  empresa: ["inventario", "vinculos", "vistorias", "km", "parceiros", "oficina_propria", "fila_mecanico", "financeiro"],
};

export function modulosDe(tipo: TipoFrotista, extraJson: string): string[] {
  let extra: Record<string, boolean> = {};
  try {
    extra = JSON.parse(extraJson) as Record<string, boolean>;
  } catch {
    extra = {};
  }
  const base = new Set(MODULOS_PADRAO[tipo]);
  for (const [k, v] of Object.entries(extra)) {
    if (v) base.add(k);
    else base.delete(k);
  }
  return [...base].filter((k) => k in MODULOS);
}

// Permissões por papel. Estrutura pronta para novos perfis no futuro.
export interface Permissoes {
  financeiro: boolean; // vê custos, financeiro e contas
  gestao: boolean; // cria usuários, vínculos, contratos, configurações
  oficina: boolean; // fila, manutenções, lavações e agendamentos
  somenteConsulta: boolean;
}

export const PERMISSOES: Record<PapelFrota, Permissoes> = {
  admin: { financeiro: true, gestao: true, oficina: true, somenteConsulta: false },
  mecanico: { financeiro: false, gestao: false, oficina: true, somenteConsulta: false },
  comando: { financeiro: true, gestao: false, oficina: false, somenteConsulta: true },
};

// ---------- Status único do veículo ----------
export type StatusVeiculoFrota = "disponivel" | "com_usuario" | "manutencao" | "lavacao" | "aguardando_liberacao" | "bloqueado";

export const STATUS_VEICULO_LABEL: Record<StatusVeiculoFrota, string> = {
  disponivel: "Disponível (no pátio)",
  com_usuario: "Com motorista/usuário",
  manutencao: "Na oficina / em manutenção",
  lavacao: "Em lavação",
  aguardando_liberacao: "Aguardando liberação",
  bloqueado: "Bloqueado",
};

export const STATUS_VEICULO_COR: Record<StatusVeiculoFrota, string> = {
  disponivel: "green",
  com_usuario: "blue",
  manutencao: "red",
  lavacao: "purple",
  aguardando_liberacao: "zinc",
  bloqueado: "red",
};

export type TipoVinculo = "continuo" | "temporario" | "turno";

export const TIPO_VINCULO_LABEL: Record<TipoVinculo, string> = {
  continuo: "Contínuo (aluguel)",
  temporario: "Temporário (carro reserva)",
  turno: "Por turno (viatura)",
};

export type TipoTarefa = "lavacao" | "preventiva" | "agendamento" | "relato" | "corretiva" | "pane";

export const TIPO_TAREFA_LABEL: Record<TipoTarefa, string> = {
  lavacao: "Lavação",
  preventiva: "Preventiva",
  agendamento: "Agendamento",
  relato: "Relato do usuário",
  corretiva: "Corretiva",
  pane: "PANE",
};

export type StatusTarefa = "pendente" | "iniciada" | "concluida" | "encaminhada";

export const STATUS_TAREFA_LABEL: Record<StatusTarefa, string> = {
  pendente: "Pendente",
  iniciada: "Iniciada",
  concluida: "Concluída",
  encaminhada: "Encaminhada a parceiro",
};

export type TipoVistoriaFrota = "entrada" | "retirada" | "devolucao" | "mensal" | "turno_retirada" | "turno_entrega";

export const TIPO_VISTORIA_FROTA_LABEL: Record<TipoVistoriaFrota, string> = {
  entrada: "Entrada na frota",
  retirada: "Retirada",
  devolucao: "Devolução",
  mensal: "Mensal (cliente)",
  turno_retirada: "Retirada do turno",
  turno_entrega: "Entrega do turno",
};

export const ITENS_VISTORIA_FROTA: [string, string][] = [
  ["frente_ok", "Frente sem avarias"],
  ["tras_ok", "Traseira sem avarias"],
  ["lado_esq_ok", "Lado esquerdo sem avarias"],
  ["lado_dir_ok", "Lado direito sem avarias"],
  ["pneus_ok", "Pneus em bom estado"],
  ["interior_ok", "Interior sem danos"],
  ["painel_ok", "Painel fotografado (km e luzes)"],
];

export type StatusPagamento = "vermelho" | "amarelo" | "verde";

export const STATUS_PAGAMENTO_LABEL: Record<StatusPagamento, string> = {
  vermelho: "Não pagou",
  amarelo: "Comprovante enviado, aguardando conferência",
  verde: "Aprovado",
};

// ---------- Entidades ----------
export interface Frotista {
  id: number;
  nome: string;
  tipo: TipoFrotista;
  documento: string;
  cidade: string;
  plano: string;
  mensalidade: number;
  condicao: string;
  modulos_extra: string;
  ativo: number;
  oficina_id: number | null;
  prazo_liberacao_dias: number;
  contato_mecanico: string;
  limite_km_mensal: number;
  custo_km_excedente: number;
  comissao_pct: number;
  taxa_fixa: number;
  taxa_fixa_periodo: "semanal" | "mensal" | "trimestral";
  alerta_km_1: number;
  alerta_km_2: number;
  intervalo_oleo_km: number;
  gasto_excessivo_pct: number;
  criado_em: string;
}

export interface UsuarioFrota {
  id: number;
  frotista_id: number;
  nome: string;
  cpf: string;
  papel: PapelFrota;
  ativo: number;
  convite: string;
  criado_em: string;
}

export interface Proprietario {
  id: number;
  frotista_id: number;
  nome: string;
  cpf: string;
  telefone: string;
}

export interface VeiculoFrota {
  id: number;
  frotista_id: number;
  proprietario_id: number | null;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  renavam: string;
  km_atual: number;
  status: StatusVeiculoFrota;
  status_motivo: string;
  valor_semanal: number;
  qr_codigo: string;
  km_ultimo_oleo: number;
  data_ultimo_oleo: string;
  criado_em: string;
}

export interface EventoStatus {
  id: number;
  veiculo_id: number;
  de: string;
  para: string;
  motivo: string;
  responsavel: string;
  data: string;
}

export interface KmFrota {
  id: number;
  veiculo_id: number;
  km: number;
  origem: "foto" | "digitado" | "vistoria" | "estimativa";
  data: string;
}

export interface Vinculo {
  id: number;
  veiculo_id: number;
  tipo: TipoVinculo;
  pessoa_tipo: "cliente" | "policial";
  pessoa_id: number;
  pessoa_nome: string;
  inicio: string;
  fim: string | null;
  contrato_id: number | null;
  tarefa_id: number | null;
  confirmado: number;
  criado_por: string;
}

export interface VistoriaFrota {
  id: number;
  veiculo_id: number;
  vinculo_id: number | null;
  tipo: TipoVistoriaFrota;
  autor: string;
  checklist: string;
  km: number;
  observacoes: string;
  confirmado_usuario: number;
  fotos: number;
  video: number;
  data: string;
}

export interface Contestacao {
  id: number;
  vistoria_id: number;
  ponto: string;
  justificativa: string;
  foto: number;
  status: "aberta" | "aceita" | "recusada";
  decisao: string;
  decidido_por: string;
  data: string;
}

export interface TarefaFrota {
  id: number;
  frotista_id: number;
  veiculo_id: number;
  tipo: TipoTarefa;
  titulo: string;
  descricao: string;
  prazo: string;
  espera: number;
  status: StatusTarefa;
  origem: string;
  solicitante: string;
  criado_em: string;
  iniciado_em: string | null;
  concluido_em: string | null;
  foto_conclusao: number;
  parceiro_id: number | null;
  mecanico_id: number | null;
  orc_pecas: number;
  orc_mao_obra: number;
  aprov_status: "nenhum" | "enviado" | "aprovado" | "recusado";
  quem_paga: "" | "locadora" | "motorista";
  desconta_proprietario: number;
  valor_motorista: number;
  motorista_pagou: number;
  custo_mao_obra: number;
  custo_pecas: number;
  diagnostico: string;
  lat: number;
  lng: number;
  grave: number;
  km_conclusao: number;
}

export interface ParceiroFrota {
  id: number;
  frotista_id: number;
  prestador_id: number | null;
  nome_convite: string;
  contato_convite: string;
  categoria: string;
  status: "vinculado" | "convidado";
  criado_em: string;
}

export interface Documento {
  id: number;
  frotista_id: number;
  dono_tipo: "veiculo" | "pessoa" | "contrato" | "proprietario" | "procuracao";
  dono_id: number;
  tipo: string;
  nome_arquivo: string;
  dados: string;
  data: string;
}

export interface SolicitacaoLocacao {
  id: number;
  frotista_id: number;
  cliente_id: number;
  veiculo_id: number | null;
  tipo: "ja_cliente" | "novo" | "balcao";
  status: "pendente" | "aprovada" | "recusada";
  documentos: string;
  motivo: string;
  codigo: string;
  criado_em: string;
  decidido_em: string | null;
}

export interface Contrato {
  id: number;
  frotista_id: number;
  cliente_id: number;
  veiculo_id: number;
  pdf_nome: string;
  status: "aguardando_pdf" | "ativo" | "encerrado";
  inicio: string;
  fim: string | null;
  valor_semanal: number;
  criado_em: string;
}

export interface PagamentoSemanal {
  id: number;
  contrato_id: number;
  semana: string;
  valor: number;
  vencimento: string;
  status: StatusPagamento;
  comprovante: string;
  motivo_recusa: string;
  conferido_por: string;
  conferido_em: string | null;
}

export interface Policial {
  id: number;
  frotista_id: number;
  nome: string;
  registro: string;
  cpf: string;
  ativo: number;
  convite: string;
  senha_hash: string;
  ativado_em: string | null;
  criado_em: string;
}

export interface ItemPlano {
  id: number;
  frotista_id: number;
  item: string;
  intervalo_km: number;
  custo_estimado: number;
}

export interface PecaTarefa {
  id: number;
  tarefa_id: number;
  estoque_id: number | null;
  descricao: string;
  quantidade: number;
  custo: number;
}
