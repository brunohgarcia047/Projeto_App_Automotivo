"use server";

import { redirect } from "next/navigation";
import { definirSenhaUsuarioFrota } from "@/lib/acesso";
import { revalidatePath } from "next/cache";
import { exigirFrota } from "@/lib/sessao-frota";
import {
  alternarUsuarioFrota,
  anexarDocumento,
  buscarVeiculoPorPlaca,
  concluirTarefa,
  confirmarVinculo,
  confirmarVistoriaUsuario,
  convidarParceiro,
  criarContestacao,
  criarItemPlano,
  criarTarefa,
  criarUsuarioFrota,
  criarVeiculoFrota,
  criarVinculo,
  criarVistoriaFrota,
  decidirContestacao,
  encaminharTarefa,
  encerrarVinculo,
  encomendarPecaFrota,
  iniciarTarefa,
  mudarStatus,
  obterTarefa,
  obterVeiculoFrota,
  obterVinculo,
  obterVistoriaFrota,
  registrarKmFrota,
  removerParceiro,
  usarPeca,
  vincularParceiro,
} from "@/lib/frota";
import { criarItemEstoque, movimentarEstoque, obterItemEstoque, obterPeca } from "@/lib/repo";
import { ITENS_VISTORIA_FROTA, type PapelFrota, type StatusVeiculoFrota, type TipoTarefa, type TipoVinculo } from "@/lib/frota-tipos";

function lerChecklist(f: FormData): Record<string, boolean> {
  const c: Record<string, boolean> = {};
  for (const [k] of ITENS_VISTORIA_FROTA) c[k] = f.get(k) === "on";
  return c;
}

async function veiculoDoFrotista(id: number) {
  const ctx = await exigirFrota();
  const v = obterVeiculoFrota(id);
  if (!v || v.frotista_id !== ctx.frota.id) redirect("/frota/veiculos");
  return { ctx, v };
}

function voltarVeiculo(id: number, extra = ""): never {
  revalidatePath(`/frota/veiculos/${id}`);
  redirect(`/frota/veiculos/${id}${extra}`);
}

// ---------- Inventário ----------
export async function cadastrarVeiculoFrota(formData: FormData) {
  const ctx = await exigirFrota({ permissao: "gestao", modulo: "inventario" });
  const placa = String(formData.get("placa") ?? "").trim();
  const modelo = String(formData.get("modelo") ?? "").trim();
  if (!placa || !modelo) redirect("/frota/veiculos?erro=Informe+placa+e+modelo");
  if (buscarVeiculoPorPlaca(ctx.frota.id, placa)) redirect("/frota/veiculos?erro=Placa+ja+cadastrada");
  const id = criarVeiculoFrota(
    {
      frotista_id: ctx.frota.id,
      placa,
      marca: String(formData.get("marca") ?? "").trim(),
      modelo,
      ano: Number(formData.get("ano")) || 0,
      renavam: String(formData.get("renavam") ?? "").trim(),
      km_atual: Number(formData.get("km")) || 0,
      valor_semanal: Number(formData.get("valor_semanal")) || 0,
    },
    ctx.usuario.nome
  );
  // vistoria de entrada com fotos e documentos do veículo
  criarVistoriaFrota({ veiculo_id: id, vinculo_id: null, tipo: "entrada", autor: ctx.usuario.nome, checklist: lerChecklist(formData), km: Number(formData.get("km")) || 0, observacoes: String(formData.get("observacoes") ?? "").trim() });
  anexarDocumento({ frotista_id: ctx.frota.id, dono_tipo: "veiculo", dono_id: id, tipo: "CRLV", nome_arquivo: `crlv-${placa.toLowerCase()}.pdf` });
  redirect(`/frota/veiculos/${id}?novo=1`);
}

export async function alterarStatusVeiculo(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { ctx } = await veiculoDoFrotista(id);
  if (!ctx.perm.gestao) voltarVeiculo(id, "?erro=Sem+permissao");
  const para = String(formData.get("status")) as StatusVeiculoFrota;
  const motivo = String(formData.get("motivo") ?? "").trim();
  if (!["disponivel", "aguardando_liberacao", "bloqueado"].includes(para)) voltarVeiculo(id);
  if ((para === "bloqueado" || para === "aguardando_liberacao") && !motivo) voltarVeiculo(id, "?erro=Informe+o+motivo");
  mudarStatus(id, para, motivo || "Liberado pelo administrador", ctx.usuario.nome);
  voltarVeiculo(id);
}

export async function registrarKmFrotaAction(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { v } = await veiculoDoFrotista(id);
  const km = Number(formData.get("km"));
  if (km > 0 && km >= v.km_atual) registrarKmFrota(id, km, formData.get("foto") === "on" ? "foto" : "digitado");
  voltarVeiculo(id);
}

// ---------- Vínculos ----------
export async function criarVinculoAction(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { ctx } = await veiculoDoFrotista(id);
  if (!ctx.perm.gestao) voltarVeiculo(id, "?erro=Sem+permissao");
  const tipo = String(formData.get("tipo")) as TipoVinculo;
  const pessoaTipo = String(formData.get("pessoa_tipo")) === "policial" ? "policial" : "cliente";
  const pessoaId = Number(formData.get("pessoa_id"));
  const nome = String(formData.get("pessoa_nome") ?? "").trim();
  if (!["continuo", "temporario", "turno"].includes(tipo) || !pessoaId) voltarVeiculo(id, "?erro=Escolha+a+pessoa");
  const vid = criarVinculo({ veiculo_id: id, tipo, pessoa_tipo: pessoaTipo, pessoa_id: pessoaId, pessoa_nome: nome || `#${pessoaId}` }, ctx.usuario.nome);
  voltarVeiculo(id, `?vinculo=${vid}`);
}

export async function encerrarVinculoAction(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { ctx } = await veiculoDoFrotista(id);
  if (!ctx.perm.gestao) voltarVeiculo(id, "?erro=Sem+permissao");
  const vin = obterVinculo(Number(formData.get("vinculo_id")));
  if (vin && vin.veiculo_id === id) encerrarVinculo(vin.id, ctx.usuario.nome, "disponivel");
  voltarVeiculo(id);
}

// ---------- Vistorias ----------
export async function registrarVistoriaVinculo(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { ctx, v } = await veiculoDoFrotista(id);
  if (!ctx.perm.gestao && !ctx.perm.oficina) voltarVeiculo(id, "?erro=Sem+permissao");
  const tipo = String(formData.get("tipo")) === "devolucao" ? "devolucao" : "retirada";
  const vin = obterVinculo(Number(formData.get("vinculo_id")));
  criarVistoriaFrota({
    veiculo_id: id,
    vinculo_id: vin?.id ?? null,
    tipo,
    autor: ctx.usuario.nome,
    checklist: lerChecklist(formData),
    km: Number(formData.get("km")) || v.km_atual,
    observacoes: String(formData.get("observacoes") ?? "").trim(),
    video: formData.get("video") === "on",
  });
  voltarVeiculo(id);
}

// Posição do usuário sobre uma vistoria (balcão). No app do usuário isto é feito por ele mesmo.
export async function posicaoUsuarioVistoria(formData: FormData) {
  const id = Number(formData.get("veiculo_id"));
  const { ctx } = await veiculoDoFrotista(id);
  if (!ctx.perm.gestao && !ctx.perm.oficina) voltarVeiculo(id);
  const vist = obterVistoriaFrota(Number(formData.get("vistoria_id")));
  if (!vist || vist.veiculo_id !== id) voltarVeiculo(id);
  if (String(formData.get("posicao")) === "contestar") {
    const ponto = String(formData.get("ponto") ?? "").trim();
    const justificativa = String(formData.get("justificativa") ?? "").trim();
    if (!ponto || !justificativa) voltarVeiculo(id, "?erro=Contestacao+exige+ponto+e+justificativa");
    criarContestacao({ vistoria_id: vist.id, ponto, justificativa, foto: formData.get("foto") === "on" });
  } else {
    confirmarVistoriaUsuario(vist.id);
    if (vist.vinculo_id) confirmarVinculo(vist.vinculo_id);
  }
  voltarVeiculo(id);
}

export async function decidirContestacaoAction(formData: FormData) {
  const ctx = await exigirFrota({ permissao: "gestao" });
  const id = Number(formData.get("contestacao_id"));
  const decisao = String(formData.get("decisao") ?? "").trim();
  if (!decisao) redirect("/frota?erro=Escreva+a+decisao");
  decidirContestacao(id, String(formData.get("resultado")) === "aceita", decisao, ctx.usuario.nome);
  const voltar = String(formData.get("voltar") ?? "/frota");
  revalidatePath(voltar);
  redirect(voltar);
}

// ---------- Fila do mecânico ----------
export async function criarTarefaAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "fila_mecanico", permissao: "oficina" });
  const veiculoId = Number(formData.get("veiculo_id"));
  const v = obterVeiculoFrota(veiculoId);
  if (!v || v.frotista_id !== ctx.frota.id) redirect("/frota/fila");
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!titulo) redirect("/frota/fila?erro=Informe+o+servico");
  const id = criarTarefa({
    frotista_id: ctx.frota.id,
    veiculo_id: veiculoId,
    tipo: (String(formData.get("tipo")) as TipoTarefa) || "agendamento",
    titulo,
    descricao: String(formData.get("descricao") ?? "").trim(),
    prazo: String(formData.get("prazo") ?? ""),
    espera: formData.get("espera") === "on",
    origem: "manual",
    solicitante: ctx.usuario.nome,
  });
  redirect(`/frota/fila/${id}`);
}

async function tarefaDoFrotista(id: number) {
  const ctx = await exigirFrota({ modulo: "fila_mecanico", permissao: "oficina" });
  const t = obterTarefa(id);
  if (!t || t.frotista_id !== ctx.frota.id) redirect("/frota/fila");
  return { ctx, t };
}

function voltarTarefa(id: number, extra = ""): never {
  revalidatePath(`/frota/fila/${id}`);
  revalidatePath("/frota/fila");
  redirect(`/frota/fila/${id}${extra}`);
}

export async function iniciarTarefaAction(formData: FormData) {
  const id = Number(formData.get("tarefa_id"));
  const { ctx } = await tarefaDoFrotista(id);
  iniciarTarefa(id, ctx.usuario);
  voltarTarefa(id);
}

export async function concluirTarefaAction(formData: FormData) {
  const id = Number(formData.get("tarefa_id"));
  const { ctx } = await tarefaDoFrotista(id);
  if (formData.get("foto") !== "on") voltarTarefa(id, "?erro=Concluir+exige+foto");
  concluirTarefa(id, ctx.usuario, {
    foto: true,
    custo_mao_obra: Number(formData.get("custo_mao_obra")) || 0,
    troca_oleo: formData.get("troca_oleo") === "on",
    observacao: String(formData.get("observacao") ?? "").trim(),
  });
  redirect("/frota/fila");
}

export async function encaminharTarefaAction(formData: FormData) {
  const id = Number(formData.get("tarefa_id"));
  const { ctx } = await tarefaDoFrotista(id);
  const prestador = Number(formData.get("prestador_id"));
  if (!prestador) voltarTarefa(id, "?erro=Escolha+o+parceiro");
  encaminharTarefa(id, prestador, ctx.usuario.nome);
  voltarTarefa(id);
}

export async function usarPecaAction(formData: FormData) {
  const id = Number(formData.get("tarefa_id"));
  const { ctx } = await tarefaDoFrotista(id);
  const erro = usarPeca(id, Number(formData.get("estoque_id")), Number(formData.get("quantidade")), ctx.usuario.nome);
  voltarTarefa(id, erro ? `?erro=${encodeURIComponent(erro)}` : "");
}

export async function encomendarPecaAction(formData: FormData) {
  const id = Number(formData.get("tarefa_id"));
  const { ctx, t } = await tarefaDoFrotista(id);
  const peca = obterPeca(Number(formData.get("peca_id")));
  if (!peca) voltarTarefa(id, "?erro=Peca+invalida");
  encomendarPecaFrota({ tarefa_id: id, veiculo_id: t.veiculo_id, frotista_id: ctx.frota.id, peca_id: peca.id, quantidade: Math.max(1, Number(formData.get("quantidade")) || 1) });
  voltarTarefa(id, "?pedido=1");
}

// ---------- Parceiros ----------
export async function vincularParceiroAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "parceiros", permissao: "gestao" });
  const prestador = Number(formData.get("prestador_id"));
  if (prestador) vincularParceiro(ctx.frota.id, prestador, String(formData.get("categoria") ?? ""));
  revalidatePath("/frota/parceiros");
  redirect("/frota/parceiros");
}

export async function convidarParceiroAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "parceiros", permissao: "gestao" });
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) redirect("/frota/parceiros?erro=Informe+o+nome");
  convidarParceiro(ctx.frota.id, nome, String(formData.get("contato") ?? "").trim(), String(formData.get("categoria") ?? ""));
  revalidatePath("/frota/parceiros");
  redirect("/frota/parceiros?convidado=1");
}

export async function removerParceiroAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "parceiros", permissao: "gestao" });
  removerParceiro(Number(formData.get("parceiro_id")), ctx.frota.id);
  revalidatePath("/frota/parceiros");
  redirect("/frota/parceiros");
}

// ---------- Minha oficina (estoque próprio, inclusive a granel) ----------
export async function adicionarItemOficina(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "oficina_propria", permissao: "oficina" });
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome || !ctx.frota.oficina_id) redirect("/frota/oficina?erro=Informe+o+nome");
  criarItemEstoque({
    prestador_id: ctx.frota.oficina_id,
    nome,
    codigo: String(formData.get("codigo") ?? "").trim(),
    marca: String(formData.get("marca") ?? "").trim(),
    linha: null,
    quantidade: Number(formData.get("quantidade")) || 0,
    unidade: String(formData.get("unidade") ?? "un"),
    custo: Number(formData.get("custo")) || 0,
    preco_venda: 0,
    minimo: Number(formData.get("minimo")) || 0,
    familia: "",
  });
  revalidatePath("/frota/oficina");
  redirect("/frota/oficina");
}

export async function movimentarItemOficina(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "oficina_propria", permissao: "oficina" });
  const item = obterItemEstoque(Number(formData.get("item_id")));
  if (!item || item.prestador_id !== ctx.frota.oficina_id) redirect("/frota/oficina");
  const tipo = String(formData.get("tipo")) as "entrada" | "saida" | "ajuste";
  const qtd = Number(formData.get("quantidade"));
  if (!["entrada", "saida", "ajuste"].includes(tipo) || !(qtd >= 0)) redirect("/frota/oficina?erro=Quantidade+invalida");
  movimentarEstoque(item.id, tipo, qtd, null, String(formData.get("motivo") ?? "Manual"));
  revalidatePath("/frota/oficina");
  redirect("/frota/oficina");
}

// ---------- Usuários (logins dos funcionários) ----------
export async function criarUsuarioFrotaAction(formData: FormData) {
  const ctx = await exigirFrota({ permissao: "gestao" });
  const nome = String(formData.get("nome") ?? "").trim();
  const papel = String(formData.get("papel")) as PapelFrota;
  if (!nome || !["admin", "mecanico"].includes(papel)) redirect("/frota/usuarios?erro=Informe+nome+e+perfil");
  const senha = String(formData.get("senha") ?? "");
  if (senha.length < 6) redirect("/frota/usuarios?erro=A+senha+precisa+ter+pelo+menos+6+caracteres");
  const id = criarUsuarioFrota({ frotista_id: ctx.frota.id, nome, cpf: String(formData.get("cpf") ?? "").trim(), papel });
  definirSenhaUsuarioFrota(id, senha);
  revalidatePath("/frota/usuarios");
  redirect(`/frota/usuarios?novo=${id}`);
}

export async function alternarUsuarioFrotaAction(formData: FormData) {
  const ctx = await exigirFrota({ permissao: "gestao" });
  const id = Number(formData.get("usuario_id"));
  if (id !== ctx.usuario.id) alternarUsuarioFrota(id, ctx.frota.id);
  revalidatePath("/frota/usuarios");
  redirect("/frota/usuarios");
}

export async function criarItemPlanoAction(formData: FormData) {
  const ctx = await exigirFrota({ modulo: "km", permissao: "gestao" });
  const item = String(formData.get("item") ?? "").trim();
  const intervalo = Number(formData.get("intervalo_km"));
  if (!item || !(intervalo > 0)) redirect("/frota/preventiva?erro=Informe+item+e+intervalo");
  criarItemPlano(ctx.frota.id, item, intervalo, Number(formData.get("custo")) || 0);
  revalidatePath("/frota/preventiva");
  redirect("/frota/preventiva");
}
