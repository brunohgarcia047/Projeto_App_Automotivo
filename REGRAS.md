# Regras de negócio por tela

Este arquivo guarda as regras que **não aparecem mais na tela**. A tela mostra só o nome do que o botão faz; a regra continua valendo no código. Quando uma regra mudar, atualize aqui e no código que a executa (indicado entre parênteses).

Nunca exibir este arquivo no app.

## Entrada, cadastros e ativação

- Cliente entra com CPF (ou CNPJ de garagem) e senha; prestador e frotista entram com CNPJ, escolhendo Admin ou Funcionário, com nome e senha. O CNPJ fica salvo no aparelho. (`lib/acesso.ts`)
- Enquanto durarem os testes, palavras-chave (cliente, locador, locatario, policial, prestador, oficina, locadora, pm, empresa) entram sem senha. Apagar antes do piloto. (`lib/acesso.ts`, bloco "ATALHOS DE TESTE")
- CPF ou CNPJ é o login e não pode se repetir. CNPJ identifica garagem (cliente) ou empresa. Senha mínima de 6 caracteres. (`actions/sessao.ts`)
- A cidade do cadastro define as coordenadas usadas para calcular proximidade dos prestadores. (`lib/repo.ts`, `coordenadasCidade`)
- Código de indicação: quem indica ganha desconto em serviço; garagem (CNPJ) ganha por indicação. (`lib/repo.ts`, `criarCliente`)
- Convite da locadora no cadastro já libera o carro para o CPF do cliente. (`actions/sessao.ts`, `cadastrarCliente`)
- Policial: o comando envia convite; ao ativar, o policial informa CPF e cria senha, e o app cria o perfil de cliente com o mesmo CPF. Depois entra pelo cartão Cliente e vê a aba "Viaturas (PM)". (`actions/frota-pm.ts`, `ativarAcessoAction`)
- Proprietário de carro da locadora entra pelo cartão Cliente com o CPF cadastrado pela locadora e vê a aba "Meus carros e faturamento" no lugar de "Alugar". (`lib/acesso.ts`, `proprietarioDoCliente`; `app/cliente/layout.tsx`)

## Cliente

### Busca e perfil do prestador
- A busca mostra orçamentos sem compromisso; a OS só é criada quando o cliente solicita. (`app/cliente/buscar`)
- Lataria tem três níveis: pequeno reparo tabelado (catálogo), médio reparo por leilão reverso (chamadas) e grande reparo por avaliação presencial gratuita. (`lib/tipos.ts`, `app/cliente/prestadores/[id]`)
- Cliente que chegou pelo QR code ou link da oficina marca a oficina como favorita e paga a taxa menor do app (5% em vez de 10%). (`lib/orcamento.ts`, `CONFIG_ORCAMENTO.taxaFavorito`)
- A linha da peça (original, primeira linha, econômica) pode ser trocada dentro da OS antes da aprovação. Só aparecem linhas com estoque na autopeça parceira. Depois de aprovada, trocar exige nova aprovação. (`actions/cliente.ts`, `trocarLinha`)
- Nenhum pagamento é feito na solicitação. O valor só é retido quando o mecânico confirma e o carro entra. Até lá o cliente cancela sem custo. (`lib/repo.ts`, `registrarEntrada`)
- Ar-condicionado: lembretes preventivos de higienização a cada 6 meses, filtro de cabine a cada 15 mil km, carga de gás a cada 2 anos. Pneus: encaixe sem agendamento, OS fechada, medida sugerida pelo modelo. Som: acessório não homologado pode afetar garantia (aviso mantido na tela). (`lib/tipos.ts`)
- Vistoria: checklist guiado com fotos obrigatórias, laudo enviado às partes na hora. Cautelar aprovada dá o selo Certificado. (`lib/repo.ts`, `emitirLaudo`)
- Insulfilm é calculado pelo porte do veículo; película 20% exibe aviso legal (mantido na tela). (`lib/orcamento.ts`)

### Ordem de serviço
- O prestador tem alguns minutos para confirmar a solicitação. (`lib/repo.ts`)
- Ao aprovar o orçamento, o serviço fica agendado e a agenda do prestador é bloqueada. (`actions/cliente.ts`, `responderOrcamento`)
- Em problema grave (OS corretiva), recusar o orçamento cobra 2 h de diagnóstico. (`lib/orcamento.ts`, `CONFIG_ORCAMENTO.horasDiagnostico`)
- Na entrada do carro o pagamento é retido (Mercado Pago com retenção; o app só instrui a liberação) e as peças são pedidas à autopeça ou baixadas do estoque. Peças são pagas direto à autopeça. (`lib/repo.ts`, `registrarEntrada`)
- Retificação: a oficina comprova o erro com foto ou nota e só trabalha após o cliente aprovar. Se o cliente recusar, leva o carro sem pagar e o valor retido volta. Erro simples de cadastro é corrigido sem cobrança. (`lib/repo.ts`, `enviarRetificacao`, `responderRetificacao`)
- Serviço pronto: o cliente aprova a vistoria de saída (libera o pagamento) ou registra avaria (abre disputa). Sem resposta em 24 h vale o aceite tácito. (`lib/repo.ts`, `aprovarSaida`)
- Garantia: peças e instalação com garantia registrada; a OS de garantia é ligada à original e sem cobrança. (`actions/cliente.ts`, `abrirGarantia`)
- Vistoria do cliente é feita ao chegar na oficina e fica registrada ao lado da vistoria do mecânico. (`components/Vistorias.tsx`)
- Nota fiscal de serviço é emitida ao fechar a OS (simulado). (`lib/repo.ts`, `concluirOS`)

### Veículos
- Ano e versão conferidos com o documento evitam peça incompatível e retificação. Na versão final uma foto do documento faz a conferência. (`actions/cliente.ts`, `conferirDocumentoVeiculo`)
- Alertas de manutenção vêm do manual do fabricante pela km, sem venda casada; a decisão técnica é da oficina. (`lib/repo.ts`, `alertasManutencao`)
- O km semanal pode vir por foto do painel ou digitado; com dois registros o app estima a média semanal. (`lib/repo.ts`, `registrarKm`, `estimativaKmSemanal`)
- O porte do veículo é usado para calcular serviços por tamanho (insulfilm). (`lib/orcamento.ts`)
- Particular anuncia grátis; garagem tem limite de anúncios grátis por mês (configurável em Regras e taxas). O histórico de serviços no app vai junto no anúncio. (`lib/repo.ts`, `criarAnuncio`)

### Conta e Premium
- Assinatura Premium é simulada nesta versão. Cliente da proteção veicular parceira ganha Premium grátis. Premium vê promoções antes de todo mundo (horas exclusivas configuráveis) e tem juros menores no parcelamento. (`lib/db.ts`, config `horas_exclusivas_premium`)
- Pontos de cliente são métrica interna do lucro gerado e não aparecem. O app devolve parte do lucro como benefício, cruzando necessidades do cliente com parceiros de pouco movimento. (`lib/repo.ts`, `economiaDoCliente`)
- Excluir conta (LGPD) apaga os dados pessoais. (`actions/locacao.ts`, `excluirContaAction`)

### Emergência
- Localização é GPS simulado (cidade do cadastro). Tarifa tabelada com teto e adicional noturno (22h-6h) ou de fim de semana. (`lib/tipos.ts`, `EMERGENCIAS`; `app/cliente/emergencia`)
- O prestador recebe a corrida com endereço, destino, km e ganho, e tem alguns minutos para aceitar. Pagamento retido até a entrega, com vídeo na coleta e na entrega. (`actions/cliente.ts`, `chamarEmergencia`)

### Lataria (leilão reverso)
- Para batidas leves. Danos graves (capotamento, estrutura) não entram no leilão: avaliação presencial gratuita. Seguradora fica fora do app por enquanto. (`app/cliente/chamadas/nova`)
- Fotos externas são obrigatórias (simuladas por caixa de marcação nesta versão). (`actions/cliente.ts`, `abrirChamada`)
- As latoarias próximas respondem com faixa de valor e teto. O teto é o máximo cobrado; aumento só com retificação justificada (foto ou nota) aprovada pelo cliente. O prestador não vê os valores dos concorrentes, só a quantidade de propostas. (`lib/repo.ts`, `enviarProposta`, `escolherProposta`)
- Atraso sobre o prazo informado pela latoaria pesa no ranking. (`lib/ranking.ts`)

### Compra e venda de carros
- Negociação por chat interno. Nunca pagar fora do app nem antes do cartório (aviso mantido na tela). (`app/cliente/anuncios/[id]`)
- Fechamento entre particulares: visita, despachante (intenção de venda) e cartório; o comprador paga pelo app no cartório antes de assinar; os dois confirmam com foto do documento e o valor é liberado ao vendedor; o comprador recebe indicações de vistoria e troca de placa. Com garagem, a conversa pode seguir no WhatsApp. (`lib/repo.ts`, anúncios)
- Vistoria condicionada: direito do comprador; os dois deixam o valor retido; aprovado paga o comprador, reprovado paga o vendedor. Se o vendedor recusar, o app mostra os riscos. (`actions/cliente.ts`, `pedirLaudo`)
- Avaliação na oficina de confiança: o comprador escolhe a oficina, preço tabelado de 1 hora + scanner, pago pelo comprador; o app fica com 10%. (`app/cliente/anuncios/[id]`)
- Financiamento pelo app com banco parceiro: regras de correspondente bancário a verificar (não programado).
- Vender: o app mostra faixa estimada de preço; o preço final é do vendedor. Defeitos declarados mostram o custo estimado nos parceiros para o comprador calcular a margem (oportunidade de repasse). Fotos no padrão do app: frente, traseira, laterais, painel, interior, estofamento (simuladas nesta versão). (`lib/repo.ts`, `classificarAnuncio`)

### Alugar (locador: quem aluga o carro)
- A placa só é aceita se bater com o carro liberado pela locadora para o CPF do cliente. O vínculo só abre depois que a locadora anexa o contrato em PDF. (`lib/frota-locacao.ts`, `confirmarPlaca`)
- Cliente já conhecido informa placa ou código e a locadora confirma. Cliente novo escolhe o carro, envia CNH e comprovante de residência e aguarda aprovação. Quem chegou direto na locadora recebe link ou QR code. (`lib/frota-locacao.ts`, `solicitarLocacao`)
- Contrato em papel, escaneado pela locadora. O contrato continua após devolução até troca de veículo ou encerramento. (`lib/frota-locacao.ts`)
- Pagamento semanal por Pix fora do app; o motorista anexa o comprovante e a locadora confere. Sem pagamento o carro pode ser bloqueado manualmente pela locadora. (`lib/frota-locacao.ts`, `enviarComprovante`, `conferirPagamento`)
- Troca de óleo: aviso ao motorista pelo intervalo de km; passando de 500 a 1.000 km do prazo (ou 5 a 7 dias), a administração da locadora é avisada. (`lib/frota-locacao.ts`, `alertaOleo`)
- Km semanal (foto do painel ou digitado) e vistoria mensal (fotos dos 4 lados, pneus, painel e vídeo curto) são obrigações do motorista. Atraso gera lembrete e depois aviso à locadora, sem penalidade automática. (`lib/frota-locacao.ts`, `obrigacoesDoVeiculo`)
- Limite mensal de km com avisos em dois pontos (configuráveis), custo do km excedente e previsão de quando o limite será ultrapassado. (`lib/frota-locacao.ts`, `resumoLimiteKm`)
- Problema relatado: o motorista agenda numa oficina liberada pela locadora; a oficina diagnostica com fotos e envia o orçamento; a locadora decide quem paga (desgaste: locadora; mau uso: motorista, que recebe o valor no app para pagar). (`lib/frota-locacao.ts`, `relatarProblema`, `aprovarOrcamentoFrota`)
- Vistorias de retirada e devolução ficam lado a lado; o motorista concorda ou contesta a devolução. A locadora decide a contestação; sem acordo, resolvem fora do app. (`lib/frota.ts`, `contestarVistoria`)
- Fim de contrato não apaga a conta: sai só o vínculo com o carro e com a locadora. O app oferece cadastrar carro próprio, alugar de novo ou ver carros à venda, pedindo autorização para ofertas. (`lib/frota-locacao.ts`, `encerrarContrato`)

### Meus carros e faturamento (locatário: dono do carro)
- Vê só os próprios carros e o extrato semanal (aluguel, comissão da locadora, manutenções descontadas, taxa fixa, líquido). Não vê localização, motoristas nem dados da operação. (`lib/frota-locacao.ts`, `extratoProprietario`)

## Prestador

### Painel e agenda
- Pedidos confirmados bloqueiam o horário automaticamente; agenda em um bloco por dia. (`lib/repo.ts`, `agendaDoDia`)
- O prestador pode fechar a agenda do dia. Prestador com agenda fechada não aparece como disponível. (`actions/prestador.ts`, `alternarAgendaAction`)
- O painel sugere promoção rápida no dia mais fraco da semana. (`lib/repo.ts`, `diaMaisFraco`)
- Patrocínio B2B (fornecedores de óleo, equipamentos) aparece no painel com dados de demanda da região. Era exemplo da especificação; o cartão foi removido até existir conteúdo real. (`app/prestador/page.tsx`)

### Ordem de serviço
- Ao responder ao pedido: aceitar bloqueia a agenda; sem itens, o orçamento é montado após o diagnóstico; recusa exige motivo e só penaliza se o prestador aparecia disponível. (`lib/repo.ts`, `responderSolicitacao`)
- O prestador define o prazo de entrega; estourar o prazo mais a tolerância (configurável) pesa no ranking. (`lib/orcamento.ts`, `CONFIG_ORCAMENTO.toleranciaAtrasoDias`; `lib/ranking.ts`)
- Cronômetro é métrica interna: terminar antes do tempo padrão recebe o tempo cheio e ganha eficiência; o cliente não vê. (`lib/repo.ts`, `cronometro`)
- Vistoria de entrada do mecânico é feita antes de registrar a entrada. Só na entrada o pagamento é retido e as peças são pedidas ao lojista ou baixadas do estoque. (`lib/repo.ts`, `registrarEntrada`)
- Retificação exige prova (foto da peça, chassi ou documento) e permissão do funcionário (mecânico-chefe). (`lib/repo.ts`, `enviarRetificacao`)
- Ao finalizar, o cliente é notificado com fotos; ele aprova a saída (libera o pagamento) ou registra avaria; sem resposta em 24 h, aceite tácito. Nota fiscal de serviço emitida ao fechar (simulado). (`lib/repo.ts`, `marcarPronta`, `concluirOS`)
- Emergência: aceite em poucos minutos; vídeo na coleta e na entrega; pagamento retido até entregar. (`lib/repo.ts`)
- Se o cliente não conferiu ano e versão com o documento, o mecânico confere o chassi na entrada. (`app/prestador/os/[id]`)

### Funcionários
- Cada oficina é uma conta com vários usuários; o dono define permissões (retificar OS, vistoriar, ver financeiro). O funcionário entra pelo CNPJ da empresa como Funcionário com nome e senha e vê só o painel, a agenda e o financeiro se tiver permissão. Na versão final o convite vira QR code. (`lib/acesso.ts`, `loginPrestador`; `app/prestador/layout.tsx`)
- Ponto e folha com comissão: próxima versão.

### Estoque e compras
- Entrada automática das peças compradas pelo app (com nota); saída automática ao usar na OS; alerta de estoque mínimo; inventário compara contagem física e registra as diferenças como ajustes. Preço de venda não pode passar o da autopeça. (`lib/repo.ts`, `movimentarEstoque`, `fecharInventario`)
- Compras: catálogo das autopeças parceiras com as três linhas lado a lado, preço, prazo e loja. Pedido automático pela OS e manual para estoque. Sem comissão nas compras do prestador. Ao marcar como entregue, entra no estoque com a nota. Devolução exige foto. (`lib/repo.ts`, `pedirPeca`, `receberPedido`)
- Equipamentos: fornecedores vendem e patrocinam; o app mostra a demanda real dos últimos 90 dias. (`lib/repo.ts`, `demandaRegiao`)

### Financeiro, histórico e avaliações
- Peças são pagas direto à autopeça e não entram no financeiro do prestador. Antecipação só com recurso do gateway ou parceira financeira, nunca dinheiro do app. (`lib/repo.ts`, `resumoFinanceiro`)
- Histórico: OS finalizadas com busca por placa ou nome; garantias com prazo e aviso de retorno; na versão final o app notifica o cliente perto da próxima revisão. (`lib/repo.ts`, `clientesProximaRevisao`)
- Só quem fez o serviço pelo app avalia. O prestador responde publicamente e pode contestar com provas; o administrador decide. Avaliação do cliente e de parceiros: próxima versão. (`lib/repo.ts`, `responderAvaliacao`)

### Divulgação, posto, laudos, outros e parceiros
- Promoção rápida (lote limitado), topo da lista e faixa da Home. Toda campanha passa pelo administrador. Promoções vão primeiro ao Premium pelas horas configuradas. Patrocínio exige número mínimo de avaliações (configurável). Topo da lista cobra por abertura de perfil; faixa da Home por visualização; a avaliação continua pesando no ranking. (`lib/repo.ts`, `criarCampanha`)
- Link de indicação da oficina: o cliente que se cadastra por ele já tem a oficina como favorita e paga a taxa menor. Cada indicado gera um ticket de patrocínio (só no início do app). (`actions/sessao.ts`, `cadastrarCliente`)
- Posto: preço atualizado diariamente; sem comissão no litro (o posto paga patrocínio); comissão só em serviços. Aparece no cartão de combustível da Home para clientes perto de casa e do trabalho. (`lib/repo.ts`, `postosProximos`)
- Vistoriador: agenda de pedidos, checklist com fotos obrigatórias, laudo na hora enviado às partes. Cautelar aprovada dá o selo Certificado. Comissão do app por laudo. (`lib/repo.ts`, `emitirLaudo`)
- Outros serviços: toda categoria nova passa pelo administrador (prazo sugerido: dois dias úteis). Serviço regulado (GNV, alarme, rastreador) exige comprovante de licença. Duplicata é checada por nome; na versão final a IA propõe campos extras e compara categorias. (`lib/repo.ts`, `proporCategoria`)
- Parceiros: aba só de prestadores para combinar encaminhamentos. Chat interno: próxima versão.

## Frotista (locadora, empresa com frota e órgão público)

### Geral
- Um único Módulo de Frotas: o tipo da empresa liga os módulos padrão; o administrador do app liga ou desliga módulos extras. Plano por mensalidade; personalização fora do padrão é taxa de implantação. (`lib/frota-tipos.ts`, `MODULOS_PADRAO`; `app/admin/frotistas`)
- Papéis: administrador vê tudo; mecânico vê fila, manutenções, lavações e agendamentos, sem financeiro; comando (PM) só consulta. (`lib/frota-tipos.ts`, `PERMISSOES`)
- Cada veículo tem um status único que muda só por ações no app, com data, hora e responsável. Em manutenção, em lavação e com usuário mudam sozinhos pelas ações da fila e dos vínculos; ao concluir a tarefa, volta a Com usuário se há vínculo, senão a Disponível. (`lib/frota.ts`, `mudarStatus`, `concluirTarefa`)
- Custo total do veículo é a soma das manutenções concluídas; o app sinaliza veículo gastando demais em relação à frota (percentual configurável). (`lib/frota.ts`, `custoVeiculo`, `gasto_excessivo_pct`)
- Preventiva: para cada item do plano, o app calcula pela média de km por dia a data em que o veículo chega ao km; na versão antecipada (PM) desconta o prazo de liberação e avisa na hora de fazer o pedido. (`lib/frota.ts`, `previsoesVeiculo`, `gerarTarefasPreventivas`)
- Fila de trabalho: tarefas vêm das lavações pedidas na devolução, das preventivas pelo km, dos agendamentos e relatos. Peça pode ser encomendada direto ao lojista sem aprovação; o pedido aparece no financeiro do administrador ligado ao carro e à tarefa. Concluir exige foto. (`lib/frota.ts`, `encomendarPeca`, `concluirTarefa`)
- Oficina própria é um prestador marcado com o frotista: aparece em primeiro lugar e com selo para os usuários da frota e não aparece nas listas gerais. Aceita produto a granel em litros; cada serviço desconta o que foi usado. (`lib/repo.ts`, `listarPrestadoresRanqueados`)
- Parceiros: vincular prestadores do app ou convidar quem não está (na versão final o convite sai por WhatsApp ou e-mail). (`lib/frota.ts`, `convidarParceiro`)
- Busca por placa, data e hora: mostra quem estava com o veículo e junta documentos do veículo, da pessoa, contrato, procuração e vistorias, para indicar multas e apurar avarias. A indicação ao Detran é manual. (`lib/frota.ts`, `buscarResponsavel`)

### Locadora
- Clientes e liberações: ver seção Alugar do cliente. Convite de balcão gera link ou QR code. (`lib/frota-locacao.ts`, `criarConvite`)
- Contratos: PDF escaneado; só depois do PDF o vínculo contínuo é criado e o carro liberado. Encerrar contrato mantém a conta do cliente. (`lib/frota-locacao.ts`, `anexarContrato`, `encerrarContrato`)
- Pagamentos: Pix fora do app; status vermelho (não pagou), amarelo (aguardando conferência), verde (aprovado). Bloqueio do carro é manual no prontuário; o app só alerta. Integração com Pix Cobrança para baixa automática: não programado. (`lib/frota-locacao.ts`, `conferirPagamento`)
- Limite de km e óleo: ver seção Alugar. Fechamento do mês calcula o excedente por motorista para conferir e cobrar. (`lib/frota-locacao.ts`, `fechamentoKm`)
- Manutenção: não existe campo "desgaste ou mau uso" para o motorista; quem decide é a locadora. Desgaste fica com a locadora, que depois desconta do proprietário. Mau uso fica com o motorista. A locadora pode comprar as peças de um lojista do app com entrega na oficina, e a oficina cobra só a mão de obra. Carro reserva é liberado com vínculo temporário, vistoria e ligação com a OS do carro principal. A oficina parceira responde na aba Frotas do painel do prestador. (`lib/frota-locacao.ts`, `aprovarOrcamentoFrota`, `liberarReserva`)
- Devolução e troca: vistoria de devolução com regra de contestação; ao fim, escolher lavação, higienização ou polimento (na oficina própria ou no parceiro, que recebe OS com pedido de busca). O status fica em lavação até concluir. Troca de veículo é devolução e retirada no mesmo atendimento, contrato continua. (`lib/frota-locacao.ts`, `registrarDevolucao`, `trocarVeiculo`)
- Entrada de veículo: carros pertencem a proprietários parceiros e ficam com a locadora por procuração. Vistoria inicial e três documentos (veículo, proprietário, procuração). A leitura por IA (simulada: campos digitados) compara nome, CPF, placa e RENAVAM; campo em branco não é comparado; divergência bloqueia o carro com aviso. A locadora desbloqueia no prontuário e o app registra quem e quando. (`lib/frota-locacao.ts`, `registrarEntradaProprietario`)
- Proprietários: cada um entra pelo perfil de cliente e vê só os próprios carros e o extrato. (`lib/frota-locacao.ts`)
- Configurações: valor semanal por carro, limite de km, custo do km excedente, alertas de km, intervalo de óleo, comissão da locadora, taxa fixa e sua periodicidade. **Pendência**: confirmar com a Car Locações se a taxa fixa é mensal ou trimestral. (`lib/frota.ts`, `salvarConfigLocadora`)

### Polícia Militar (órgão público)
- Quadro das viaturas: verde em condições; amarelo manutenção próxima (média de km e prazo de liberação); vermelho em manutenção, parada ou PANE; cinza aguardando liberação da licitação. (`lib/frota-pm.ts`, `corDaViatura`)
- Vistorias diárias por viatura e turno, com policial, fotos, km e relato; relatos com problema ficam no topo. (`lib/frota-pm.ts`, `vistoriasDiarias`)
- Comando: só consulta. Previsão anual de manutenções (12 meses, pela média de km e pelo plano) serve para pedir verba ao governo. Tempo parado por viatura e etapa. O app não substitui a licitação. (`lib/frota-pm.ts`, `previsaoAnual`, `tempoParado`)
- Policiais: o comando cadastra por planilha (nome;registro;CPF); registro repetido é ignorado; cada um recebe convite para ativar e criar senha. Guarda só nome, registro e CPF. Ao sair da corporação, o comando desativa só o perfil PM; o perfil pessoal fica. (`lib/frota-pm.ts`, `importarPoliciais`, `alternarPolicial`)
- Diagnóstico para licitação: o mecânico do batalhão gera diagnóstico com fotos, vídeo e lista de peças; a viatura fica aguardando liberação. (`lib/frota-pm.ts`, `encaminharParaLicitacao`)
- Policial: retira a viatura pelo QR code (nesta versão, código digitado) com vistoria rápida e km. Viatura em manutenção, parada ou em uso não pode ser retirada. Botão PANE liga para o mecânico do batalhão (contato definido pelo comando) e registra viatura, GPS e horário, marcando vermelho no quadro. Entregar encerra o vínculo do turno. (`lib/frota-pm.ts`, `retirarViatura`, `acionarPane`, `entregarViatura`)

## Administrador do app

- Painel geral: valores retidos ficam no gateway; o app só instrui a liberação. Pontos são métrica interna do lucro por cliente. Central de negociação com parceiros ociosos sugeridos pela IA: próxima versão. (`app/admin/page.tsx`)
- Aprovações: cadastros, categorias da aba Outros e pedidos de patrocínio. Serviço regulado exige licença antes da aprovação. Cadastro de prestador novo é aprovado automaticamente nesta versão. (`lib/repo.ts`, `decidirCategoria`)
- Disputas: o app reúne as provas (vistorias lado a lado, fotos, notas); a decisão final é das partes ou da justiça. Liberar ao prestador conclui a OS; estornar ao cliente cancela. Punição exige revisão humana. (`lib/repo.ts`, `resolverDisputa`)
- Regras e taxas: comissões (10% padrão, 5% favorito), preço do Premium, horas exclusivas do Premium, adicionais do guincho, limite de anúncios grátis das garagens, mínimo de avaliações para patrocínio, pesos do ranking. Muda-se o número, não o código. Tempos padrão dos serviços: edição pela tela na próxima versão. (`lib/db.ts`, tabela `config`; `lib/orcamento.ts`; `lib/ranking.ts`)
- Aparência: cores, fontes, logo e banners editáveis. Tema pronto substitui as cores. Ponto de partida: fundo escuro com amarelo de destaque, inspirado no capacete do Senna, sem copiar o desenho. Upload de imagem da logomarca: próxima versão. (`app/admin/aparencia`)
- Ranking: pesos de avaliação, proximidade, tempo de resposta, aceitação e preço; cada entrega atrasada desconta. O prestador nunca vê a fórmula. Punição por algoritmo exige revisão humana. (`lib/ranking.ts`, `PESOS_RANKING`)
- Métricas de qualidade: eficiência pelo cronômetro, retificações frequentes, alertas de serviço desnecessário. Monitoramento educa antes de punir; punição exige revisão humana e direito de defesa. (`lib/repo.ts`, `metricasQualidade`)

## Componentes compartilhados

- Orçamento: valores são estimativa calculada pelo app (margem configurável); a escolha técnica da peça, o diagnóstico e a garantia são responsabilidade da oficina (aviso mantido na tela). Item de segurança com linha econômica recebe recomendação de avaliar primeira linha ou original. (`lib/orcamento.ts`, `calcularOrcamento`)
- Vistorias: nesta versão são checklist; na versão final cada item pede foto (quatro lados, interior, painel; na frota, também pneus). O cliente tem 24 h para contestar a vistoria de saída; depois vale o aceite tácito. Divergência entre as duas vistorias é destacada. (`components/Vistorias.tsx`, `components/VistoriaFrota.tsx`)

## Administrador: ferramentas de análise (somente leitura)

Estas telas só leem os dados e as regras que já existem. Nenhuma delas altera comissão, taxa, prazo ou preço. (`lib/admin-analise.ts`)

- **Central** (`/admin/central`): lista única de pendências ordenada por urgência. Disputa aberta há 2 dias ou mais é urgente (prioridade 1). Pagamento retido de OS pronta, orçamento enviado sem resposta há 3 dias ou mais, prestador com 2 alertas de qualidade ou mais: prioridade 2. Pedido sem confirmação há 1 dia ou mais, campanha pendente e nova categoria em análise: prioridade 3. (`pendenciasCentral`)
- **Painel geral**: funil das OS (pedidos, com orçamento, aprovados, concluídas, concluídas sem disputa; os dois primeiros e o terceiro são estimados pelo status atual da OS) e saúde (taxa de disputa = disputas ÷ OS; prestadores com 3 ou mais avaliações; conversão em aprovação = aprovados ÷ com orçamento). A lista de OS ganhou busca e filtro por status. (`funilOS`, `saudeOperacao`)
- **Detalhe da OS** (`/admin/os/[id]`): mostra peças, mão de obra, divisão do pagamento (mesma conta do orçamento), vistorias e histórico. Não libera nem estorna pagamento: isso continua só pela decisão da disputa e pela aprovação do cliente. (`calcularOrcamento`)
- **Disputas**: indicadores (em andamento, taxa, tempo médio em aberto), comparativos por tipo e por prestador, desfecho das resolvidas (pelo estado do pagamento da OS) e, em cada disputa aberta, o contexto: valor da OS, taxa de disputas do prestador contra a geral e casos parecidos já resolvidos. A decisão continua manual. O prazo por etapa do documento de referência não foi adotado porque criaria regra nova. (`resumoDisputas`, `contextoDisputa`)
- **Aprovações**: campanhas de patrocínio mostram se o prestador atinge o mínimo de avaliações configurado; só informa, não bloqueia.
- **Ranking**: simulador de pesos. Mexer nos controles só reordena a lista na tela, sem gravar; "Restaurar" volta aos pesos reais. Com os pesos reais, os pontos simulados são iguais aos do app. (`components/RankingSimulado.tsx`, `fatoresRanking`)
- **Regras e taxas**: simulador de OS (peças, margem da oficina, mão de obra e taxa do app por origem) e de guincho (saída + ida e volta por km, adicionais limitados ao teto); usam os valores salvos e não gravam. (`components/Simuladores.tsx`)
- **Aparência**: mostra o contraste do texto sobre o botão, o fundo e os cartões (mínimo recomendado 4,5 para 1). Só avisa. (`components/ContrasteCor.tsx`)
- **Não adotado do documento de referência** (criaria regras novas): planos pagos de oficina com mensalidade, MRR, preço de frota por veículo e taxa de gestão, garantia de 90 dias pela plataforma, patrocínio por dia.

## Base de referência de veículos (manutenção, padrões e defeitos crônicos)

Dados da planilha `Manutencao_preventiva_Top100_Blumenau.xlsx` (159 linhas de modelo/motor, 14 padrões, 94 defeitos, 103 fontes). Código: `lib/referencia.ts`, `lib/schema-referencia.ts`, `lib/seed-referencia.ts`, `lib/referencia/*.json`. Componentes: `components/FichaReferencia.tsx`.

- A base é referência, não ordem. A decisão técnica é da oficina, e o app não faz venda casada.
- Nenhum valor aparece sem a origem ao lado (manual da montadora, fonte técnica, referência de mercado, prática de oficina, a confirmar, busca automática).
- Intervalo de óleo nos alertas: usa o da montadora quando existe; sem ele, vale a prática de oficina (10.000 km ou 6 meses), sempre dita como prática. Considera também o tempo, não só a km. Na locadora e na PM, o intervalo do modelo substitui o fixo da empresa quando existir.
- Fluido de freio, amortecedor e filtros extras são sugestões preventivas: nunca obrigação, nunca condição de garantia.
- Valor "a confirmar" mostra o aviso "a confirmar no manual ou na etiqueta do carro".
- Defeito crônico é do **modelo**, não do carro; todo texto que o mostra diz isso. O defeito registrado numa OS é gravado com o nome do modelo da base (ex.: "Gol"), não com a versão digitada.
- No anúncio de venda só aparecem defeitos com origem identificada. Itens de compilação feita com IA ficam de fora até o Admin conferir com outra fonte (`MOSTRAR_COMPILACAO_NO_ANUNCIO` em `referencia.ts`).
- Correção vinda de OS só muda a base depois da aprovação do Admin, exige prova (foto do manual, etiqueta ou peça) e fica marcada "ajuste de OS"; não é apagada quando a planilha é recarregada. Defeito novo de OS entra "em análise" e só aparece aos outros depois da aprovação.
- Carro fora da base salva normalmente, fica "em análise" e mostra os padrões gerais.
- Telas: cliente (meu veículo, buscar serviço), prestador (OS), frota (prontuário, preventiva), anúncio e vender, Admin (`/admin/base-veiculos`).
