# Levantamento dos textos das telas (para aprovação)

Data: 16/11/2026. Base: `limpeza-textos-das-telas.md`. Nada foi alterado ainda.

Legenda da coluna Ação: **remover** = o texto sai e a regra vai para o código e para `REGRAS.md`; **trocar por "..."** = fica só o nome curto; **manter** = exceção prevista (aviso legal, consentimento, erro, confirmação curta, tela vazia).

## 1. Tela de entrada, cadastros e ativação

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Entrada | Texto de topo | "Protótipo v0.3 (spec v9). Escolha com qual perfil quer entrar para testar as telas. Não há senha nesta versão." | O documento anterior mandou manter; o atual proíbe citar versão e spec. **Decidir**: sugiro remover |
| Entrada | Descrição dos cartões | "Faça seu login com CPF e senha. É novo por aqui? Cadastre-se já!" (e a versão CNPJ) | manter (definido pelo documento anterior) |
| Entrada | Campo de login | "CPF (ou clique para ver os perfis de teste)" | manter enquanto os atalhos de teste existirem |
| Cadastro de cliente | Subtítulo | "Cadastro enxuto: só o essencial. Outros dados são pedidos quando forem necessários." | remover |
| Cadastro de cliente | Ajuda do campo CPF/CNPJ | "É o seu login. CNPJ identifica garagem ou frota." | remover |
| Cadastro de cliente | Ajuda do campo convite | "Link ou QR code que a locadora gerou para você." | remover |
| Cadastro de cliente | Ajuda do campo cidade | "Usada para calcular a proximidade dos prestadores." | remover |
| Cadastro de cliente | Ajuda do campo indicação | "Indique um amigo: quem indica ganha desconto em serviço." | remover |
| Cadastro de cliente | Botão | "Criar conta e cadastrar meu veículo" | trocar por "Criar conta" |
| Cadastro de prestador | Subtítulo | "Cadastro da empresa e do administrador. Depois você cadastra os funcionários dentro do painel." | remover |
| Cadastro de prestador | Ajuda do campo nome do admin | "Você entra com este nome e a senha abaixo." | remover |
| Cadastro de prestador | Botão | "Cadastrar e entrar" | trocar por "Cadastrar" |
| Cadastro de frotista | Subtítulo | "Locadora, órgão público (como a Polícia Militar) ou empresa com frota. Depois você cria os logins..." | remover |
| Cadastro de frotista | Ajuda do campo nome do admin | "Você entra com este nome e a senha abaixo." | remover |
| Cadastro de frotista | Botão | "Cadastrar e entrar" | trocar por "Cadastrar" |
| Ativar acesso (policial) | Subtítulo | "Convite enviado pelo comando. Ao aceitar, você passa a ver as viaturas liberadas pela PM dentro do seu perfil de cliente." | remover |
| Ativar acesso (policial) | Ajuda do campo CPF | "Depois de ativar, você entra pelo cartão Cliente com este CPF e a senha." | remover |
| Ativar acesso (policial) | Aviso fixo | "Este convite já foi usado. Entre pelo cartão Cliente, com CPF e senha." | trocar por "Convite já usado" |

## 2. Cliente (inclui locador, locatário e policial dentro do perfil de cliente)

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Início | Campo de busca | "O que seu carro precisa? Ex.: trocar pneus, barulho ao frear, insulfilm..." | trocar por "O que seu carro precisa?" |
| Início | Texto sem favoritos | "Marque seus prestadores favoritos para agendar mais rápido." | trocar por "Nenhum favorito" |
| Início | Texto sem pedidos | "Nenhum pedido em andamento. Use a busca acima para começar." | trocar por "Nenhum pedido em andamento" |
| Buscar | Subtítulo | "Digite o que precisa ou escolha a categoria. Você vê orçamentos sem compromisso; a OS só é criada quando você agenda." | remover |
| Buscar | Campo de busca | "Ex.: trocar pneus, carro não liga, insulfilm, ar não gela..." | trocar por "O que seu carro precisa?" |
| Buscar | Texto da lataria | "Lataria e pintura tem três níveis: ... e grande reparo com avaliação presencial gratuita." | remover (ficam só as três opções) |
| Buscar | Tela vazia | "Não entendi “x”. Tente palavras como “óleo”, “freio”, “pneu”..." | trocar por "Nada encontrado para “x”" |
| Perfil do prestador | Ajuda do campo linha | "Você pode trocar a linha dentro da OS antes da aprovação." | remover |
| Perfil do prestador | Ajuda do campo favorito | "Simula o QR code / link de WhatsApp da oficina (taxa menor)." | remover |
| Perfil do prestador | Aviso fixo | "Prestador favorito: seus pedidos aqui pagam a taxa menor do app (cliente trazido pela oficina)." | remover |
| Perfil do prestador | Aviso fixo (som) | "Instalação de acessório não homologado pode afetar a garantia de carro novo. A oficina registra fotos da fiação..." | manter só a 1ª frase (aviso de segurança) |
| Perfil do prestador | Aviso fixo (ar-condicionado) | "Serviços preventivos com lembrete: higienização a cada 6 meses, filtro de cabine a cada 15 mil km..." | remover |
| Perfil do prestador | Aviso fixo (pneus) | "Encaixe sem agendamento. OS fechada, sem venda casada. Medida sugerida pelo modelo do carro." | remover |
| Perfil do prestador | Parágrafo (vistoria) | "Checklist guiado com fotos obrigatórias, laudo na hora enviado às partes. Cautelar aprovada dá o selo Certificado." | remover |
| Perfil do prestador | Parágrafo | "Nenhum pagamento é feito agora. O valor só é retido quando o mecânico confirma e o carro entra. Até lá você cancela sem custo." | remover |
| Perfil do prestador | Opções de pedido | "Serviço de catálogo (preço calculado)" / "Corretivo (tem um problema, precisa diagnosticar)" / "Avaliação presencial gratuita (grande reparo)" | trocar por "Serviço de catálogo" / "Diagnóstico" / "Avaliação presencial" |
| Perfil do prestador | Título | "Insulfilm: calcular pelo meu carro" | trocar por "Calcular insulfilm" |
| Perfil do prestador | Botão | "Calcular e solicitar" | trocar por "Solicitar" |
| OS (detalhe) | Aviso de retificação | "A oficina pediu uma retificação com prova. Veja os itens destacados e aprove a diferença ou recuse. Se recusar, você leva o carro sem pagar e o valor retido volta." | trocar por "Retificação pendente" |
| OS (detalhe) | Parágrafo | "Só aparecem linhas com estoque na autopeça parceira. Depois de aprovada, trocar exige nova aprovação." | remover |
| OS (detalhe) | Parágrafo | "Revise o orçamento. Ao aprovar, o serviço fica agendado." | remover |
| OS (detalhe) | Parágrafo | "Em problemas graves, recusar cobra 2 h de diagnóstico." | remover (aviso só no momento da recusa) |
| OS (detalhe) | Parágrafo | "Tudo certo. Leve o carro na data marcada. Na entrada, o pagamento é retido e as peças são pedidas." | trocar por "Agendado" |
| OS (detalhe) | Parágrafo | "Você recusou o orçamento. O prestador pode enviar uma nova proposta." | trocar por "Orçamento recusado" |
| OS (detalhe) | Parágrafo | "Serviço concluído. Avalie de 1 a 5 em cada critério." | trocar por "Avaliar serviço" |
| OS (detalhe) | Parágrafo | "Peças e instalação com garantia registrada. Abre uma OS de garantia ligada a esta, sem cobrança." | remover |
| OS (detalhe) | Parágrafo | "Faça ao chegar na oficina. Fica registrada ao lado da vistoria do mecânico." | remover |
| OS (detalhe) | Parágrafo | "Mercado Pago com retenção; o app só instrui a liberação. Peças pagas direto à autopeça." | remover |
| OS (detalhe) | Texto de status | "Solicitação enviada! O prestador tem alguns minutos para confirmar. Nenhum pagamento foi feito ainda." | trocar por "Aguardando confirmação" |
| OS (detalhe) | Texto de status | "Serviço pronto! Veja as fotos e a vistoria de saída. Aprove para liberar o pagamento ou registre uma avaria. Sem resposta em 24 h, vale o aceite tácito." | trocar por "Serviço pronto" |
| OS (detalhe) | Botões | "Aprovar vistoria de saída e liberar pagamento" / "Registrar avaria (abre disputa)" / "Recusar e retirar o carro" / "Cancelar sem custo" | trocar por "Aprovar saída" / "Registrar avaria" / "Recusar" / "Cancelar" |
| Meus pedidos | Subtítulo | "Todas as ordens de serviço que você abriu." | remover |
| Meus veículos | Subtítulo | "Prontuário de cada veículo: km, vistorias, serviços, garantias e laudos." | remover |
| Veículo (detalhe) | Aviso fixo | "Ano e versão ainda não foram conferidos com o documento. Isso evita peça incompatível e retificação na oficina." | trocar por "Ano e versão não conferidos" |
| Veículo (detalhe) | Parágrafo | "Nenhum alerta no momento. Continue registrando o km." | trocar por "Nenhum alerta" |
| Veículo (detalhe) | Parágrafo | "Referência do manual do fabricante, sem venda casada. A decisão técnica é da oficina." | remover |
| Veículo (detalhe) | Parágrafo | "Cautelar aprovada dá o selo Certificado e valoriza o carro na venda." | remover |
| Veículo (detalhe) | Parágrafo | "Particular anuncia grátis. O histórico de serviços no app vai junto." | remover |
| Veículo (detalhe) | Tela vazia | "Nenhum serviço registrado para este veículo. O histórico no app valoriza o carro na revenda." | trocar por "Nenhum serviço registrado" |
| Veículo (detalhe) | Confirmação | "Veículo cadastrado! Faça a vistoria inicial para começar o prontuário." | trocar por "Veículo cadastrado" |
| Veículo (detalhe) | Título / caixa | "Alertas de manutenção (manual pela km)" / "Conferi com o documento / chassi" | trocar por "Alertas de manutenção" / "Conferi com o documento" |
| Novo veículo | Subtítulo | "Depois do cadastro você faz a vistoria inicial gratuita e o prontuário do veículo começa." | remover |
| Novo veículo | Ajuda do campo porte | "Usado para calcular serviços por tamanho (ex.: insulfilm)." | remover |
| Novo veículo | Texto | "Evita erro de peça incompatível. Na versão final, uma foto do documento faz isso." | remover |
| Novo veículo | Confirmação | "Conta criada! Agora cadastre seu primeiro veículo." | trocar por "Conta criada" |
| Adicionar veículo | Subtítulo e cartões | "Escolha como o veículo entra na sua conta." / "Cadastre placa, modelo, ano e km. O prontuário começa com a vistoria inicial grátis." / "Veja as locadoras parceiras, os carros e o valor da semana. A placa só vale se bater com o carro liberado para o seu CPF." | remover (ficam os dois botões "Cadastrar veículo" e "Alugar") |
| Favoritos | Subtítulo | "Seus prestadores favoritos: solicite serviços... Favorito vindo pelo QR da oficina paga a taxa menor (5%)." | remover |
| Favoritos | Tela vazia | "Nenhum favorito ainda. Marque a estrela no perfil de um prestador." | trocar por "Nenhum favorito" |
| Promoções | Etiqueta | "Exclusivo Premium por enquanto." | trocar por "Exclusivo Premium" |
| Conta | Parágrafo | "Nesta versão a assinatura é simulada, sem cobrança. Cliente da proteção veicular parceira ganha Premium grátis." | remover |
| Conta | Parágrafo | "Os pontos internos não aparecem. O app devolve parte do lucro como benefício: a IA cruza suas necessidades com parceiros de pouco movimento." | remover |
| Conta | Lista do plano | "✓ Promoções dos prestadores antes de todo mundo / ✓ Juros menores ou zero no parcelamento / ✓ Todas as funcionalidades principais" | manter (benefícios oferecidos ao cliente) |
| Conta | Lista do plano | "· Recebe só promoções dos prestadores, depois do Premium" | remover |
| Emergência | Subtítulo | "Sua localização (GPS simulado): Cidade. Escolha o tipo de problema, veja quem está perto e o valor tabelado." | trocar por "Localização: Cidade" |
| Emergência | Parágrafo | "O prestador recebe a corrida com endereço, destino, km e ganho, e tem alguns minutos para aceitar. Pagamento retido até a entrega." | remover |
| Emergência | Aviso de tarifa | "Tarifa com adicional ... (noturno / fim de semana)" | trocar por "Adicional noturno: +R$ X" (só o valor real) |
| Emergência | Campo endereço | "Ex.: carro parou na BR-101 km 210" | trocar por "Onde você está?" |
| Postos | Subtítulo | "Preços atualizados diariamente pelos postos parceiros. Distância a partir de casa ou trabalho. Mapa entra na próxima versão." | remover |
| Outros | Subtítulo | "Serviços alternativos cadastrados pelos prestadores e aprovados pela administração (engate, GNV, lava-rápido móvel, socorro...)." | remover |
| Outros (detalhe) | Parágrafo | "A categoria foi criada a partir do que o prestador declarou; a responsabilidade pelo serviço é dele." | manter (aviso legal de responsabilidade) |
| Lataria (chamadas) | Subtítulo | "Médio reparo de lataria: você descreve o dano com fotos, as latoarias próximas respondem com faixa de valor e teto, e você escolhe." | remover |
| Nova chamada | Subtítulo | "Para batidas leves: para-choque, capô ou para-lama amassado, lanterna trincada. A chamada apita nas latoarias próximas." | remover |
| Nova chamada | Aviso fixo | "Danos graves (capotamento, estrutura) não entram no leilão: agende uma avaliação presencial gratuita... Seguradora fica fora do app por enquanto." | remover |
| Nova chamada | Parágrafo | "Nesta versão as fotos são simuladas por checkbox." | remover |
| Nova chamada | Campo descrição | "Ex.: bati atrás de outro carro, para-choque dianteiro quebrado e capô levemente amassado" | trocar por "Descreva o dano" |
| Nova chamada | Caixas e botão | "Fotos externas anexadas (obrigatório)" / "Fotos internas anexadas (se possível)" / "Enviar para as latoarias próximas" | trocar por "Fotos externas" / "Fotos internas" / "Enviar chamada" |
| Chamada (detalhe) | Parágrafo | "O teto é o máximo cobrado. Aumento só com justificativa e prova (foto ou nota fiscal da peça), aprovado por você." | remover |
| Chamada (detalhe) | Tela vazia | "Nenhuma proposta ainda. As latoarias respondem com faixa de valor e teto." | trocar por "Nenhuma proposta ainda" |
| Chamada (detalhe) | Confirmação | "Chamada enviada às latoarias próximas. As propostas aparecem aqui." | trocar por "Chamada enviada" |
| Comprar carro | Subtítulo | "Busque por modelo, filtre por ano e km e escolha a classificação. Negociação por chat interno com aviso anti-golpe." | remover |
| Anúncio (detalhe) | Aviso fixo | "Aviso anti-golpe: nunca pague fora do app nem antes do cartório..." | manter (aviso legal) |
| Anúncio (detalhe) | Texto | "Informações declaradas pelo vendedor." | manter (aviso legal) |
| Anúncio (detalhe) | Parágrafo | "Direito do comprador. Os dois deixam o valor retido: aprovado, paga o comprador; reprovado, paga o vendedor. Se o vendedor recusar, o app mostra os riscos." | remover |
| Anúncio (detalhe) | Parágrafo | "Você escolhe a oficina e pede que o vendedor leve o carro. Preço tabelado de 1 hora + scanner, pago por você; o app fica com 10%." | remover |
| Anúncio (detalhe) | Parágrafo | "Financiamento pelo app com banco parceiro: regras de correspondente bancário a verificar." | remover |
| Anúncio (detalhe) | Lista de etapas | "Visita agendada pelo app e negociação." / "Despachante (intenção de venda) e cartório." / "Nenhum dinheiro retido antes do cartório..." / "Os dois confirmam no app com foto do documento..." / "O comprador recebe indicações de vistoria e troca de placa até a transferência." | remover |
| Anúncio (detalhe) | Confirmação e título | "Vistoria solicitada. A empresa parceira agenda e emite o laudo na hora; as partes recebem." / "Defeitos declarados e custo estimado nos parceiros" | trocar por "Vistoria solicitada" / "Defeitos declarados" |
| Vender | Ajuda do campo preço | "O app mostra uma faixa estimada e dicas; o preço final é seu." | remover |
| Vender | Parágrafo | "O app mostra o custo estimado de cada reparo nos parceiros para o comprador calcular a margem." | remover |
| Vender | Títulos e campos | "Oportunidade de repasse: marque os defeitos (opcional)" / "Fotos no padrão do app (frente, traseira, laterais, painel, interior, estofamento)" / "Como o anúncio será classificado" / campo "Único dono, revisões em dia, pneus novos..." | trocar por "Defeitos (opcional)" / "Fotos" / "Classificação" / campo "Descrição" |
| Vender | Texto | "Nesta versão as fotos são simuladas." | remover |
| Alugar | Subtítulo | "Alugar um veículo de uma locadora parceira. A placa só é aceita se bater com o carro liberado para o seu CPF." | remover |
| Alugar | Parágrafo | "A locadora liberou um carro para o seu CPF. Digite a placa para o app puxar os dados. O vínculo só abre depois que a locadora anexar o contrato (PDF)." | remover (fica o campo "Placa" e o botão "Confirmar placa") |
| Alugar | Parágrafo | "A locadora anexou o contrato. Digite a placa para o app puxar os dados do carro para a sua conta. Só vale se bater com o carro liberado para o seu CPF." | remover (idem) |
| Alugar | Aviso fixo | "Carro devolvido. O contrato continua: a locadora fará a troca de veículo ou o encerramento. Veja abaixo as vistorias e conteste, se for o caso." | trocar por "Carro devolvido" |
| Alugar | Aviso de óleo | "Troca de óleo: faltam X km. Agende numa oficina agora; a administração da locadora já foi avisada." | trocar por "Troca de óleo: faltam X km" |
| Alugar | Aviso de obrigações | "Falta registrar o km da semana. Falta fazer a vistoria mensal. A locadora é avisada se passar de alguns dias; não há penalidade automática." | trocar por "Falta registrar o km da semana" / "Falta a vistoria mensal" |
| Alugar | Parágrafos | "A oficina diagnostica com fotos e envia o orçamento; a locadora decide quem paga." / "Fotos dos 4 lados, dos pneus e do painel, mais um vídeo curto." / "Sua conta continua. Você pode..." | remover |
| Alugar | Campo problema | "Ex.: barulho na suspensão" | trocar por "Descreva o problema" |
| Alugar | Títulos | "Pagamento semanal (Pix fora do app)" / "Sou cliente novo: escolha o carro" / "Contrato anexado: confirme a placa" / "Vistorias: retirada e devolução" | trocar por "Pagamento da semana" / "Escolher carro" / "Confirmar placa" / "Vistorias" |
| Alugar | Botões | "Enviar documentos e pedir aprovação" / "Pedir confirmação à locadora" / "Relatar e agendar" / "Pagar (Pix)" / "Excluir minha conta (LGPD)" | trocar por "Enviar documentos" / "Pedir confirmação" / "Relatar problema" / "Anexar comprovante" / "Excluir conta" |
| Alugar | Status | "Aprovado pela locadora. Sem custo para você." | trocar por "Aprovado pela locadora" |
| Alugar | Caixa de consentimento | "Autorizo receber ofertas de aluguel e de carros à venda" | manter (consentimento) |
| Meus carros e faturamento | Subtítulo | "Consulta dos seus carros e do extrato semanal. Você não vê localização, motoristas nem dados da operação." | remover |

## 3. Prestador (administrador e funcionário)

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Painel | Colunas do quadro | "Aguardando aprovação / entrada" / "Prontos (aguardando cliente)" | trocar por "Aguardando" / "Prontos" |
| Painel | Botão da agenda | "Agenda aberta hoje (fechar)" / "Agenda fechada (abrir)" | trocar por "Fechar agenda" / "Abrir agenda" |
| Painel | Cartão de patrocínio | "Motul Lubrificantes · óleo a granel com entrega em 24 h... Equipamentos: scanner com retorno em 14 meses pela demanda da região." | remover (exemplo da especificação) |
| Agenda | Subtítulo | "Pedidos confirmados bloqueiam o horário automaticamente. Versão simples: um bloco por dia." | remover |
| OS (detalhe) | Ajuda do campo prazo | "Você define o prazo. Estourar prazo + tolerância pesa no ranking." | remover |
| OS (detalhe) | Ajuda do campo prova | "Foto da peça, do chassi ou do documento; nesta versão descreva." | remover |
| OS (detalhe) | Aviso fixo | "O cliente ainda não conferiu ano e versão com o documento. Confira o chassi na entrada para evitar peça incompatível." | trocar por "Ano e versão não conferidos pelo cliente" |
| OS (detalhe) | Aviso fixo | "OS de garantia ligada à OS #X. Sem cobrança ao cliente." | trocar por "Garantia da OS #X" |
| OS (detalhe) | Aviso fixo | "Corrida de emergência: aceite em poucos minutos. Vídeo na coleta e na entrega; pagamento retido até entregar." | trocar por "Emergência" |
| OS (detalhe) | Parágrafo | "Nenhum item ainda. Adicione peças e mão de obra ao lado." | trocar por "Nenhum item" |
| OS (detalhe) | Parágrafo | "Cronômetro é métrica interna. Terminar antes recebe o tempo cheio e ganha eficiência." | remover |
| OS (detalhe) | Parágrafo | "O cliente aprova a vistoria de saída (libera o pagamento) ou registra avaria. Sem resposta em 24 h, aceite tácito." | remover |
| OS (detalhe) | Textos de status | "Orçamento enviado. Aguardando aprovação do cliente." / "Aguardando o cliente aprovar a vistoria de saída. Nota fiscal de serviço será emitida ao fechar." / "Retificação enviada. Aguardando o cliente aprovar a diferença." / "O cliente recusou o orçamento. Ajuste os itens e envie novamente." | trocar por "Aguardando o cliente" / "Aguardando aprovação da saída" / "Retificação enviada" / "Orçamento recusado" |
| OS (detalhe) | Botões | "Enviar orçamento ao cliente" / "▶ Iniciar serviço" / "■ Terminar" / "Carro entrou: reter pagamento e pedir peças" / "Cheguei: reter pagamento" / "Enviar retificação ao cliente" / "Pronto: enviar ao cliente" / "Finalizar: notificar o cliente com fotos" / "Aceitar orçamento e agendar" | trocar por "Enviar orçamento" / "Iniciar" / "Concluir" / "Registrar entrada" / "Cheguei" / "Enviar retificação" / "Serviço pronto" / "Finalizar" / "Aceitar" |
| OS (detalhe) | Título | "Vistoria de entrada (mecânico)" | trocar por "Vistoria de entrada" |
| Funcionários | Subtítulo | "Cada oficina é uma conta com vários usuários; o dono define as permissões. O funcionário entra pelo QR code e vê só as OS encaminhadas a ele." | remover |
| Funcionários | Ajuda do campo senha | "Ele entra pelo CNPJ da empresa, escolhendo Funcionário, com o nome e esta senha." | remover |
| Funcionários | Parágrafo | "Ponto e folha com comissão opcional entram na próxima versão." | remover |
| Funcionários | Confirmação | "X cadastrado. Código do convite: Y. Na versão final, isso vira um QR code: o funcionário escaneia, baixa o app e cai no cadastro da oficina." | trocar por "X cadastrado" |
| Funcionários | Botão e caixa | "Gerar convite (QR code)" / "Pode retificar OS (mecânico-chefe)" | trocar por "Cadastrar" / "Pode retificar OS" |
| Estoque | Subtítulo | "Entrada automática das peças compradas pelo app (com nota), saída automática ao usar na OS, alerta de mínimo e inventário." | remover |
| Estoque | Ajuda do campo preço | "Não pode passar o da autopeça." | remover (vira mensagem de erro) |
| Estoque | Parágrafo | "Inventário: preencha a contagem física; o sistema mostra e registra as diferenças." | remover |
| Estoque | Campo motivo | "Ex.: compra no balcão, perda, uso interno" | trocar por "Motivo" |
| Estoque | Aviso de estoque mínimo | "X item(ns) no estoque mínimo: ..." | manter (alerta real) |
| Estoque | Confirmação | "Inventário fechado. Diferenças viraram ajustes no histórico." | trocar por "Inventário fechado" |
| Compras | Subtítulo | "Catálogo das autopeças parceiras com as três linhas lado a lado, preço, prazo e loja. Pedido automático pela OS e manual para estoque. Sem comissão nas compras do prestador." | remover |
| Compras | Parágrafo | "Fornecedores vendem e patrocinam. O app mostra a demanda real dos últimos 90 dias para você decidir." | remover |
| Compras | Exemplo | "máquina de câmbio automático R$ 25 mil. Com a demanda da região, se paga após ~40 trocas." | remover |
| Compras | Títulos e botão | "Compras (peças e equipamentos)" / "Equipamentos: retorno com dados da região" / "devolver (foto)" | trocar por "Compras" / "Equipamentos" / "Devolver" |
| Compras | Confirmação | "Pedido feito. Quando chegar, marque como entregue: entra no estoque com a nota." | trocar por "Pedido feito" |
| Financeiro | Subtítulo | "Mês X. Peças são pagas direto à autopeça e não entram aqui. Nota fiscal de serviço emitida automaticamente ao fechar a OS (simulado)." | trocar por "Mês X" |
| Financeiro | Parágrafo | "Antecipação só com recurso do gateway ou parceira financeira, nunca dinheiro do app." | remover |
| Financeiro | Título | "Contas a receber (OS pagas pelo app)" | trocar por "Contas a receber" |
| Histórico | Subtítulo | "OS finalizadas com busca por placa ou nome. Ficha completa com vistorias, peças, retificações e tempo. Garantias com prazo e aviso de retorno." | remover |
| Histórico | Parágrafos | "OS de garantia é ligada à original e sem cobrança." / "Na versão final o app notifica o cliente e sugere agendar com você." | remover |
| Avaliações | Subtítulo | "Só quem fez o serviço pelo app avalia. Você responde publicamente e pode contestar com provas; o administrador decide." | remover |
| Avaliações | Parágrafo | "Prestador avalia o cliente (visível só a prestadores) e avalia outros prestadores parceiros. Entra na próxima versão." | remover |
| Divulgação | Subtítulo | "Promoção rápida (lote limitado para fazer caixa), topo da lista e faixa da Home. Toda campanha passa pelo administrador. Promoções vão primeiro ao Premium por X h." | remover |
| Divulgação | Aviso fixo | "Banner com QR code e link por WhatsApp: o cliente se cadastra pela oficina, já a tem como favorita e paga a taxa menor. Seu link: ... Cada cliente indicado gera um ticket de patrocínio (só no início do app)." | trocar por campo "Seu link de indicação" com o link |
| Divulgação | Parágrafo | "Topo da lista cobra quando o cliente abre o perfil; faixa da Home por visualização. Avaliação continua pesando." | remover |
| Frotas | Subtítulo | "Serviços encaminhados por frotistas parceiros. Em manutenção, faça o diagnóstico com fotos e envie o orçamento separado em peças e mão de obra. Lavação: conclua quando o carro estiver pronto." | remover |
| Frotas | Confirmações | "Orçamento enviado ao frotista. Aguarde a aprovação." / "Serviço concluído. O status do veículo foi atualizado." | trocar por "Orçamento enviado" / "Serviço concluído" |
| Parceiros | Subtítulo | "Aba visível só a prestadores. Um serviço complementa o outro: combine encaminhamentos e trabalhos em conjunto. Chat interno vem na próxima versão." | remover |
| Outros | Subtítulo | "Cadastro flexível para nichos (engate e rack, GNV, lava-rápido móvel...). Toda categoria nova passa pelo administrador antes de aparecer ao cliente. Prazo sugerido: dois dias úteis." | remover |
| Outros | Parágrafo | "Serviço regulado: envie o comprovante de licença para ser aprovado." | trocar por rótulo "Comprovante de licença" |
| Outros | Parágrafo | "Na versão final, a IA propõe campos extras conforme o tipo e compara com as categorias existentes para evitar duplicatas. Aqui, a checagem de duplicata é por nome." | remover |
| Outros | Títulos e caixa | "Outros serviços (categorias novas)" / "Serviço regulado (GNV, alarme, rastreador...)" | trocar por "Outros serviços" / "Serviço regulado" |
| Outros | Confirmação | "Categoria enviada para revisão. Enquanto isso, cadastre os serviços dela." | trocar por "Categoria enviada para revisão" |
| Posto | Subtítulo | "Atualize o preço diariamente. Sem comissão no litro: o posto paga patrocínio; comissão só em serviços. Aparece no cartão de combustível da Home dos clientes perto de casa e do trabalho." | remover |
| Posto | Parágrafo | "Patrocínio: destaque no cartão da Home e na faixa de anúncios. Peça em Divulgação." | remover |
| Posto | Botão | "Salvar preços de hoje" | trocar por "Salvar preços" |
| Laudos (vistoria) | Subtítulo | "App do vistoriador: agenda de pedidos, checklist guiado com fotos obrigatórias e laudo na hora enviado às partes. Cautelar aprovada dá o selo Certificado ao veículo." | remover |
| Laudos (vistoria) | Parágrafo | "Financeiro com a comissão do app por laudo aparece na aba Financeiro." | remover |
| Laudos (vistoria) | Botão | "Aprovar e emitir laudo" | trocar por "Aprovar" |
| Chamadas (lataria) | Subtítulo | "Médio reparo por leilão reverso: responda com faixa de valor e teto. O cliente vê avaliação, preço e distância." | remover |
| Chamada (detalhe) | Ajuda do campo prazo | "Atraso sobre o prazo que você informa pesa no ranking." | remover |
| Chamada (detalhe) | Parágrafo | "O teto é o máximo cobrado. Acima disso, só com retificação justificada (foto ou nota fiscal da peça)." | remover |
| Chamada (detalhe) | Campo | "Ex.: inclui pintura do para-choque e alinhamento do capô" | trocar por "O que está incluído" |
| Chamada (detalhe) | Confirmação | "Proposta enviada. O cliente compara e escolhe." | trocar por "Proposta enviada" |

## 4. Frotista (administrador e mecânico): locadora e empresa

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Painel da frota | Subtítulo | "Nome da empresa · plano: X · condição comercial..." | trocar por "Nome da empresa" (plano e condição são internos) |
| Painel da frota | Títulos | "Avisos de manutenção preventiva (pela média de km por dia)" / "Contestações de vistoria para decidir" | trocar por "Manutenção preventiva" / "Contestações" |
| Veículos | Subtítulo | "Cada veículo tem um status único, que muda só por ações no app, com data, hora e responsável." | remover |
| Veículos | Parágrafos | "Documentos, fotos e vistoria de entrada ficam no prontuário." / "Carros de proprietários parceiros entram por Locação > Entrada de veículo (com conferência dos documentos)." | remover |
| Veículos | Botão | "Cadastrar com vistoria de entrada" | trocar por "Cadastrar veículo" |
| Veículo (detalhe) | Parágrafos | "Soma das manutenções concluídas. O app sinaliza quando o veículo gasta demais em relação à frota." / "Em manutenção, em lavação e com usuário mudam sozinhos pelas ações da fila e dos vínculos." / "Documentos do veículo ficam no prontuário; o motorista e o contrato aparecem na..." | remover |
| Veículo (detalhe) | Confirmação | "Veículo cadastrado com vistoria de entrada." | trocar por "Veículo cadastrado" |
| Veículo (detalhe) | Botões e títulos | "Encerrar vínculo (volta a Disponível)" / "Vistorias: retirada e devolução lado a lado" / "Prontuário: manutenções concluídas" / "Disponível (desbloquear / liberar)" / "Usuário concorda" / "Usuário contesta" | trocar por "Encerrar vínculo" / "Vistorias" / "Manutenções concluídas" / "Disponível" / "Concordar" / "Contestar" |
| Fila | Subtítulo | "Tarefas vêm das lavações pedidas na devolução, das preventivas pelo km e dos agendamentos ou relatos dos usuários. O cartão abre o histórico do carro e o problema relatado." | remover |
| Tarefa (detalhe) | Parágrafos | "O status do veículo muda sozinho: volta a Com usuário se há vínculo, senão a Disponível." / "Gera o diagnóstico completo (fotos, vídeo e lista de peças) para lançar no sistema de licitação. A viatura fica aguardando liberação. O app não substitui a licitação." | remover |
| Tarefa (detalhe) | Confirmação | "Peça encomendada direto, sem aprovação. O pedido aparece no financeiro do administrador, ligado ao carro e à tarefa." | trocar por "Peça encomendada" |
| Tarefa (detalhe) | Campo peças | "Ex.: kit de solenoides (uma peça por linha)" | trocar por "Uma peça por linha" |
| Tarefa (detalhe) | Botões | "Encomendar ao lojista (sem aprovação)" / "Foi troca de óleo (zera o aviso)" / "▶ Iniciado" / "✔ Concluído (com foto)" / "Gerar diagnóstico e encaminhar" / "Ver diagnóstico para a licitação" | trocar por "Encomendar" / "Troca de óleo feita" / "Iniciar" / "Concluir" / "Encaminhar diagnóstico" / "Ver diagnóstico" |
| Preventiva / Manutenções futuras | Subtítulo | "Avisos de manutenção preventiva calculados pela média de km por dia de cada veículo." (e a variante com data do pedido) | remover |
| Minha oficina | Subtítulo | "Oficina própria com o selo de oficina própria, em primeiro lugar para os usuários da frota. Aceita produto a granel em litros; cada serviço desconta o que foi usado." | remover |
| Minha oficina | Aviso de estoque baixo | "Estoque baixo: ... Encomende peças pela fila ou em Compras." | manter só "Estoque baixo: ..." |
| Parceiros | Subtítulo | "Vincule prestadores que já estão no app ou convide quem ainda não está: oficinas, latoaria, ar-condicionado, lavação e proteção veicular." | remover |
| Parceiros | Confirmação | "Convite registrado. Na versão final ele sai por WhatsApp ou e-mail." | trocar por "Convite registrado" |
| Financeiro | Subtítulo | "Custo total por veículo, com sinal de veículo gastando demais, e pedidos de peças feitos direto pelo mecânico, ligados ao carro e à tarefa." | remover |
| Usuários | Subtítulo | "O administrador cria os logins dos funcionários. Administrador vê tudo; mecânico vê só a fila, as manutenções, as lavações e os agendamentos, sem o financeiro. A estrutura aceita novos perfis no futuro." | remover |
| Usuários | Confirmação | "Login criado para X. Ele entra pelo CNPJ da empresa com o nome e a senha definidos." | trocar por "Login criado" |
| Busca por placa | Subtítulo | "Mostra quem estava com o veículo naquele momento e junta os documentos... A indicação ao Detran é manual; o app só guarda e encontra os dados." | remover |
| Busca por placa | Tela vazia | "Nenhum vínculo registrado nessa data e hora: o veículo estava no pátio, na oficina ou sem responsável." | trocar por "Nenhum vínculo nessa data e hora" |
| Locação (visão geral) | Subtítulo | "Funções de locadora ligadas a este frotista: entrada do cliente, contrato, pagamento semanal, limite de km, manutenção, devolução e proprietários." | remover |
| Locação (visão geral) | Textos | "Nenhum atraso de km semanal ou vistoria mensal. Não há penalidade automática." / "Atrasos do motorista (aviso à locadora)" | trocar por "Nenhum atraso" / "Atrasos" |
| Clientes e liberações | Subtítulo | "Quem já é cliente informa placa ou código e a locadora confirma. Cliente novo vê carros e valor da semana, envia a CNH e a locadora aprova ou recusa. Quem chegou direto na locadora recebe um link ou QR code." | remover |
| Clientes e liberações | Botão | "Cadastrar e gerar link / QR code" | trocar por "Gerar convite" |
| Contratos | Subtítulo | "O contrato continua em papel: o funcionário escaneia e sobe o PDF. O vínculo do carro só é liberado depois do PDF anexado. Busca por nome, CPF ou placa." | remover |
| Contratos | Ajuda do campo PDF | "Nesta versão digite o nome do arquivo." | remover |
| Contratos | Confirmações | "Contrato encerrado. A conta do cliente foi mantida; saiu só o vínculo com o carro." / "PDF anexado. Vínculo contínuo criado e carro liberado ao motorista." | trocar por "Contrato encerrado" / "Contrato anexado" |
| Contratos | Botões | "Anexar PDF e liberar o carro" / "Encerrar contrato (sem apagar a conta)" | trocar por "Anexar contrato" / "Encerrar contrato" |
| Pagamentos | Subtítulo | "Pix fora do app. O motorista anexa o comprovante; você confere. Vermelho: não pagou. Amarelo: aguardando conferência. Verde: aprovado. O bloqueio do carro é manual (no prontuário do veículo); o app só alerta." | remover (as cores viram status "Não pago" / "Em conferência" / "Aprovado") |
| Pagamentos | Parágrafo | "Futuro: integração com Pix Cobrança do banco para a baixa automática (não programado agora)." | remover |
| Pagamentos | Status | "atrasado: o carro pode ser bloqueado" | trocar por "Atrasado" |
| Limite de km e óleo | Subtítulo | "Limite mensal de X km. Avisos aos Y e aos Z km, com o que falta, o custo do km excedente (R$) e a previsão de quando o limite será ultrapassado." | trocar por "Limite mensal: X km" |
| Limite de km e óleo | Parágrafo | "O aviso vai ao motorista e insiste para agendar. Passou de 500 a 1.000 km do prazo, ou de 5 a 7 dias, o alerta vai para o administrativo. Km semanal e vistoria mensal atrasados geram lembretes e depois aviso à locadora, sem penalidade automática." | remover |
| Limite de km e óleo | Títulos | "Fechamento do mês: valor excedente por motorista" / "Troca de óleo e obrigações do motorista" | trocar por "Excedente do mês" / "Troca de óleo e obrigações" |
| Manutenção | Subtítulo | "O motorista relata o problema e agenda numa oficina liberada pela locadora. A oficina diagnostica com fotos e manda o orçamento separado em peças e mão de obra. Você aprova e define quem paga." | remover |
| Manutenção | Aviso fixo | "Não existe campo “desgaste ou mau uso” para o motorista: quem decide é a locadora. Desgaste fica com a locadora, que depois desconta do proprietário. Mau uso fica com o motorista, que recebe o valor no app para pagar." | remover |
| Manutenção | Parágrafo | "A oficina parceira responde na aba Frotas do painel do prestador." | remover |
| Manutenção | Opções | "Desgaste: locadora (depois desconta do proprietário)" / "Mau uso: motorista (recebe o valor no app)" / "· depois desconta do proprietário" | trocar por "Desgaste" / "Mau uso" (o terceiro sai) |
| Manutenção | Texto | "A locadora compra as peças de um lojista do app (entrega na oficina); a oficina cobra só a mão de obra" | remover |
| Manutenção | Confirmação | "Carro reserva liberado com vínculo temporário, vistoria e ligação com a OS do carro principal." | trocar por "Carro reserva liberado" |
| Devolução e troca | Subtítulo | "Vistoria de devolução com a regra de contestação. Ao fim, marque se o carro precisa de lavação, higienização ou polimento. Troca de veículo: devolução e retirada no mesmo atendimento, o contrato continua." | remover |
| Devolução e troca | Parágrafos | "O motorista vê as duas e concorda ou contesta no app dele. Você decide as contestações em..." / "O status fica “em lavação” até concluir e depois volta para “disponível”." / "A conta do cliente não é apagada: sai só o vínculo com o carro e com a locadora. O app oferece cadastrar carro próprio, alugar de novo ou ver carros à venda, pedindo autorização para ofertas." / "Carros em lavação acompanham o status na fila do mecânico." / "...Sem acordo, resolvem fora do app." | remover |
| Devolução e troca | Confirmações | "Troca concluída no mesmo atendimento. O contrato continua com o novo carro." / "Devolução registrada: retirada e devolução lado a lado" | trocar por "Troca concluída" / "Devolução registrada" |
| Devolução e troca | Opções de lavação | "Lavar aqui (vai para a fila do mecânico)" / "Enviar ao parceiro (OS com pedido de busca)" | trocar por "Lavar na oficina própria" / "Enviar ao parceiro" |
| Entrada de veículo | Subtítulo | "Os carros pertencem a proprietários parceiros e ficam com a locadora por procuração. Vistoria inicial e três documentos: do veículo, do proprietário e a procuração. A IA lê e compara nome, CPF, placa e RENAVAM; se algo não bater, o carro fica bloqueado com aviso." | remover |
| Entrada de veículo | Parágrafos | "Campo em branco não é comparado." / "A locadora pode desbloquear no prontuário do veículo; o app registra quem desbloqueou e quando." | remover |
| Entrada de veículo | Título | "Dados lidos pela IA dos 3 documentos (simulado: digite o que está escrito em cada um)" | trocar por "Documentos" |
| Entrada de veículo | Confirmação e botão | "Carro cadastrado: documentos conferem. Disponível na frota." / "Cadastrar carro e conferir documentos" | trocar por "Carro cadastrado" / "Cadastrar carro" |
| Proprietários | Subtítulo | "Cada proprietário cria uma conta no app e vê apenas os seus carros e o extrato. Sem localização, sem dados dos motoristas e sem dados da operação." | remover |
| Configurações | Subtítulo | "Valor semanal de cada carro, limite de km, custo do km excedente, comissão e taxa fixa do proprietário." | remover |
| Configurações | Ajuda do campo taxa fixa | "Pendente: confirmar com a Car Locações se é mensal ou trimestral." | remover (pendência vai para REGRAS.md) |

## 5. Polícia Militar: comando, mecânico do batalhão e policial

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Quadro das viaturas | Subtítulo | "Todas as viaturas do batalhão. Verde: em condições. Amarelo: manutenção próxima (pela média de km e pelo prazo de liberação). Vermelho: em manutenção, parada ou PANE. Cinza: aguardando liberação da licitação." | remover (cada cartão ganha a etiqueta curta: "Em condições", "Manutenção próxima", "Parada", "Aguardando licitação") |
| Vistorias diárias | Subtítulo | "Lista por viatura e por turno, com o policial, as fotos, o km e o relato. Os relatos com problema ficam no topo." | remover |
| Comando | Subtítulo | "Consulta do comando. A previsão anual serve para pedir a verba ao governo. O app não substitui a licitação." | remover |
| Comando | Parágrafo | "Calculada pela média de km por dia de cada viatura e pelo plano de manutenção (Manutenções futuras)." | remover |
| Comando | Títulos | "Previsão anual de manutenções (próximos 12 meses)" / "Prontuário e custo total por viatura" / "Contato do mecânico (botão PANE)" / "Cadastro de policiais (planilha), ativação e desativação" / "Busca por viatura, data e hora" | trocar por "Previsão anual" / "Custo por viatura" / "Contato do mecânico" / "Policiais" / "Busca por placa" |
| Comando | Confirmação | "Contato do mecânico atualizado. O botão PANE passa a usar o novo número." | trocar por "Contato atualizado" |
| Policiais | Subtítulo | "O comando cadastra os policiais por planilha (importação em lote). Cada policial recebe um convite para ativar o acesso e criar a senha. Guarda só o necessário: nome, registro e CPF. Cada policial tem 2 perfis separados: pessoal e PM; ao sair da corporação, o comando desativa só o perfil PM." | remover |
| Policiais | Ajuda do campo planilha | "Cole as linhas da planilha. Registro repetido é ignorado." | trocar por rótulo "Uma linha por policial: nome;registro;CPF" |
| Policiais | Botões | "Importar e gerar convites" / "desativar PM" / "reativar PM" | trocar por "Importar" / "Desativar" / "Reativar" |
| Diagnóstico | Subtítulo | "Pronto para copiar para o sistema de licitação. O app não substitui a licitação." | remover |
| Diagnóstico | Parágrafo | "Fotos e vídeo do diagnóstico ficam anexados à tarefa (simulado nesta versão)." | remover |
| Viaturas (policial) | Subtítulo | "Perfil PM: só as viaturas. O seu perfil pessoal é outro e não aparece aqui." | remover |
| Viaturas (policial) | Parágrafo | "Escaneie o QR code da viatura (nesta versão, digite o código impresso nela, ex.: VTR-0007), faça a vistoria rápida e informe o km. Viatura em manutenção não pode ser retirada." | remover (fica o campo "Código da viatura") |
| Viaturas (policial) | Texto do PANE | "Viatura, localização GPS e horário enviados. Ligando para o mecânico do batalhão:" / "Liga direto para o mecânico do batalhão (X) e registra viatura, GPS e horário." | trocar por "Ligar para o mecânico" (o segundo sai) |
| Viaturas (policial) | Campo problema | "Ex.: barulho na roda dianteira" | trocar por "Descreva o problema" |
| Viaturas (policial) | Confirmações | "Viatura retirada. Vistoria e km registrados. Bom turno!" / "Viatura entregue. O vínculo do turno foi encerrado." / "Problema relatado ao mecânico do batalhão." | trocar por "Viatura retirada" / "Viatura entregue" / "Problema relatado" |

## 6. Administrador do app

| Tela | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Painel geral | Subtítulo | "Painel geral: clientes, prestadores, OS do dia, faturamento, comissões, Premium. Valores retidos ficam no gateway; o app só instrui a liberação." | remover |
| Painel geral | Parágrafo | "Os pontos são métrica interna do lucro gerado por cliente. A central de negociação com parceiros ociosos sugeridos pela IA entra na próxima versão. Hoje a Home sugere promoções..." | remover |
| Aprovações | Subtítulo | "Cadastros, categorias da aba Outros e pedidos de patrocínio. Serviços regulados exigem licença antes da aprovação." | remover |
| Aprovações | Parágrafo | "Cadastros de prestadores novos: aprovação automática nesta versão (todos os prestadores são de exemplo)." | remover |
| Aprovações | Botão | "Mais dados" | trocar por "Pedir mais dados" |
| Disputas | Subtítulo | "Contestações, avarias, atrasos, estornos e golpes. O app reúne as provas (vistorias lado a lado, fotos, notas); a decisão final é das partes ou da justiça. Punição exige revisão humana." | remover |
| Disputas | Opções | "Liberar ao prestador (conclui a OS)" / "Estornar ao cliente (cancela a OS)" | trocar por "Liberar ao prestador" / "Estornar ao cliente" |
| Regras e taxas | Subtítulo | "Comissões, preço do Premium, tempos padrão, adicionais do guincho, limite de anúncios das garagens e pesos do ranking. Muda-se o número, não o código." | remover |
| Regras e taxas | Parágrafo | "Edição dos tempos padrão pela tela entra na próxima versão; hoje vêm dos dados de exemplo." | remover |
| Regras e taxas | Confirmação | "Regras salvas. Já valem para novos cálculos." | trocar por "Regras salvas" |
| Aparência | Subtítulo | "Cores, fontes, logo e banners editáveis sem mexer no código. Ponto de partida: fundo escuro com amarelo de destaque, inspirado no capacete do Senna..." | remover |
| Aparência | Ajudas de campo | "Nome ainda não definido na spec." / "Escolher um tema substitui as cores abaixo." | remover |
| Aparência | Parágrafo | "Logomarca: fonte itálica com sensação de velocidade e faixa amarelo-verde-azul. Upload de imagem entra na próxima versão." | remover |
| Aparência | Confirmação | "Aparência salva. Recarregue qualquer tela para ver." | trocar por "Aparência salva" |
| Frotistas | Subtítulo | "Um único Módulo de Frotas. O tipo da empresa liga os módulos padrão; o administrador do app liga ou desliga módulos extras para cada frotista. Plano: mensalidade de uso; personalização fora do padrão é taxa de implantação à parte." | remover |
| Frotistas | Campo plano | "Ex.: teste gratuito de 30 dias" | remover |
| Frotistas | Confirmação e botão | "Frotista criado com oficina própria e um login de administrador." / "Salvar módulos e plano" | trocar por "Frotista criado" / "Salvar" |
| Ranking | Subtítulo | "Pesos atuais: avaliação X, proximidade Y, tempo de resposta Z, aceitação W, preço V; cada entrega atrasada desconta U. O prestador nunca vê esta fórmula; punição por algoritmo exige revisão humana. Distâncias a partir de ..." | remover (os pesos já são campos em Regras e taxas) |
| Métricas de qualidade | Subtítulo | "Ranking, eficiência pelo cronômetro, retificações frequentes e alertas de serviço desnecessário. Monitoramento educa antes de punir; punição exige revisão humana e direito de defesa." | remover |

## 7. Componentes usados em várias telas

| Componente | Elemento | Texto atual | Ação |
| --- | --- | --- | --- |
| Orçamento | Parágrafo | "Valores são estimativa calculada pelo app. A escolha técnica da peça, o diagnóstico e a garantia são responsabilidade da oficina perante o cliente." | manter (aviso legal de responsabilidade) |
| Orçamento | Nota | "* Item de segurança com linha econômica: a oficina recomenda avaliar primeira linha ou original." | trocar por "Item de segurança: avalie primeira linha ou original" (aviso de segurança) |
| Orçamento | Status da peça | "pedida ao lojista / baixada do estoque" | trocar por "Pedida" / "Do estoque" |
| Vistorias (cliente e prestador) | Parágrafo | "Nesta versão é um checklist. Na versão final cada item pede foto (quatro lados, interior e painel)." | remover |
| Vistorias (cliente e prestador) | Parágrafo | "O cliente tem 24 h para contestar; depois vale o aceite tácito." | remover |
| Vistorias (cliente e prestador) | Texto | "As duas vistorias batem. Nenhuma divergência." | trocar por "Sem divergências" |
| Vistorias (cliente e prestador) | Campo | "Ex.: risco na porta direita" | trocar por "Observações" |
| Vistoria da frota | Parágrafo | "Nesta versão é um checklist. Na versão final cada item pede foto (4 lados, pneus e painel)." | remover |
| Vistoria da frota | Texto e campo | "As duas vistorias batem. Nenhuma divergência." / "Ex.: risco na porta direita" | trocar por "Sem divergências" / "Observações" |

## 8. O que fica como está (exceções do documento)

- Avisos legais: anti-golpe na venda de carros, "Informações declaradas pelo vendedor", responsabilidade da oficina no orçamento, responsabilidade do prestador na categoria "Outros", acessório não homologado (1ª frase).
- Consentimentos: "Autorizo receber ofertas de aluguel e de carros à venda"; botão "Excluir conta".
- Mensagens de erro (aparecem só quando o erro acontece).
- Telas vazias de uma linha: "Fila vazia", "Nenhum aviso", "Nenhum anúncio com esses filtros", "Nenhuma chamada aberta no momento", "Nenhuma promoção disponível agora", "Nenhum funcionário cadastrado", "Placa não encontrada nesta frota", "Nenhum relato ou orçamento em aberto".
- Alertas com dado real: estoque mínimo, troca de óleo (km que falta), pagamento atrasado.
- Benefícios do plano Premium (oferta ao cliente, não regra interna).
- Nomes de abas e menus (já são curtos).

## 9. Depois da aprovação

1. Aplicar um perfil por vez, na ordem: entrada e cadastros, cliente, prestador, frotista, PM, administrador, componentes.
2. Cada regra removida vira comentário no código, junto da função, e entra em `REGRAS.md` (novo arquivo na raiz, organizado por tela).
3. Ao terminar cada perfil, testar as funções da tela e registrar no `historico.md`.
