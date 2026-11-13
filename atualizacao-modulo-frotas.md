# Atualização do app: Módulo de Frotas (Car Locações e Polícia Militar)

## Instruções para o desenvolvedor (Claude Code)

- Isto é uma **atualização** do app que já existe. Não reescreva o que já funciona.
- **Reaproveite** os módulos existentes: cadastro de usuário, cadastro de veículo, vistoria, km semanal, OS, oficina, estoque, pedidos de peças aos lojistas e notificações.
- Crie **um único Módulo de Frotas genérico**, com funções que se ligam ou desligam por tipo de empresa (locadora, órgão público, empresa com frota). Não crie um app separado para cada cliente.
- Implemente **uma fase por vez**, na ordem abaixo. Teste cada fase antes de passar para a próxima.
- Antes de começar cada fase, leia o código atual e me mostre um plano curto do que vai criar ou alterar.

---

## FASE 1: Núcleo do Módulo de Frotas (comum a todos os frotistas)

### 1.1 Cadastro do frotista
- Tipo de empresa: Locadora, Órgão público, Empresa com frota.
- O tipo escolhido liga os módulos padrão daquele tipo. O administrador do app (tela do desenvolvedor) pode ligar ou desligar módulos extras para cada frotista.
- Plano: mensalidade de uso. Personalização fora do padrão é cobrada à parte, como taxa de implantação. A Car Locações começa em teste gratuito e a PM usa de graça, em troca de marketing.

### 1.2 Perfis de acesso dentro do frotista
- **Administrador:** vê tudo (frota, clientes ou usuários, contratos, financeiro) e cria os logins dos funcionários.
- **Mecânico:** vê só a fila da oficina, as manutenções, as lavações e os agendamentos. **Não vê o financeiro.**
- Deixar a estrutura pronta para criar outros perfis no futuro, mas por ora só esses dois.

### 1.3 Inventário de veículos da frota
- Cada veículo tem: placa, modelo, km, documentos, fotos e vistoria de entrada.
- **Status único**, que muda só por ações no app, com registro de data, hora e responsável:
  - Disponível (no pátio)
  - Com motorista/usuário X
  - Na oficina / em manutenção
  - Em lavação
  - Aguardando liberação (para órgão público)
  - Bloqueado (com motivo)
- **Prontuário do veículo:** histórico completo das manutenções (data, km, serviço, oficina, peças, custo, dias parado), vistorias, relatos e vínculos.
- O app soma o **custo total por veículo** e sinaliza quando um veículo está gastando demais.

### 1.4 Vínculo veículo e pessoa
Três tipos de vínculo, todos com data e hora de início e fim:
- **Contínuo:** aluguel (locadora).
- **Temporário:** carro reserva, ligado à OS do carro principal.
- **Por turno:** viatura da PM, que dura só aquele turno.

**Busca por placa + data + hora:** mostra quem estava com o veículo e junta numa pasta os documentos do veículo, do motorista, a procuração e o contrato, prontos para baixar. Serve para indicar multas e apurar avarias. A indicação da multa ao Detran é feita manualmente pelo frotista; o app só guarda e encontra os dados.

### 1.5 Vistorias
- Vistoria de entrada e de saída do veículo, com fotos.
- Na vistoria de retirada, o usuário **confirma no app** que viu e concorda.
- Na devolução, o app mostra as **duas vistorias lado a lado**. O usuário pode concordar ou contestar, marcando o ponto contestado com justificativa ou foto. O frotista revê e decide. Sem acordo, resolvem fora do app.

### 1.6 Km e avisos
- Km informado com foto do painel e digitado (função que já existe).
- Previsão pela **média de km por dia** de cada veículo.
- Avisos de manutenção preventiva calculados por essa média.

### 1.7 Prestadores do frotista
- Aba **"Parceiros"**: o frotista vincula prestadores que já estão no app ou envia convite para quem não está (oficinas, latoaria, ar-condicionado, lavação, proteção veicular).
- Aba **"Minha oficina"**: oficina própria, usando o **mesmo módulo das oficinas parceiras** (OS, estoque, pedido de peças aos lojistas, contato com prestadores favoritados). Aparece para os usuários do frotista com o selo de oficina própria e em primeiro lugar.
- Estoque próprio aceita produto a granel, controlado em litros (ex.: óleo). Cada serviço desconta o que foi usado e o app avisa quando o estoque está baixo.

### 1.8 Tela do mecânico (fila de trabalho)
- Fila única de cartões: placa, modelo, serviço e prazo. Carros com alguém esperando ficam no topo, em destaque.
- As tarefas vêm de: lavações pedidas na devolução, preventivas pelo km e agendamentos ou relatos dos usuários.
- O cartão abre o histórico do carro e o problema relatado.
- Botões **Iniciado** e **Concluído (com foto)**. O status do veículo muda sozinho.
- Botão **Encaminhar** para mandar o serviço a uma oficina parceira.
- O mecânico registra as peças usadas e pode **encomendar peças direto**, sem aprovação. Cada pedido aparece no financeiro do administrador, ligado ao carro e à OS.

---

## FASE 2: Funções de Locadora (Car Locações)

### 2.1 Entrada do cliente
- Cadastro básico do app (nome e CPF). Em "Adicionar veículo" aparecem duas opções: **Veículo próprio** ou **Alugar um veículo**, que mostra as locadoras parceiras.
- **Já é cliente da locadora:** informa placa ou código, e a locadora confirma.
- **Cliente novo:** vê os carros e o valor da semana, envia a CNH e os documentos, e a locadora aprova ou recusa.
- **Cliente que chegou direto na locadora:** a locadora cadastra os dados dele pelo painel e gera um **link ou QR code** para ele criar a conta no app.
- Depois de liberado, o cliente digita a placa e o app puxa os dados do carro. **A placa só é aceita se bater com o carro liberado para aquele CPF.**

### 2.2 Contrato
- O contrato continua sendo assinado em papel. O funcionário **escaneia e sobe em PDF**.
- **O vínculo do carro só é liberado depois que o PDF do contrato for anexado.**
- Busca de contratos por nome, CPF ou placa.

### 2.3 Durante a locação
- Km toda semana, com foto e digitado.
- Vistoria digital **mensal** feita pelo cliente: fotos dos 4 lados, dos pneus e do painel, mais um vídeo curto.
- Se o cliente atrasar o km ou a vistoria: lembretes por alguns dias e depois aviso à locadora. Não há penalidade automática.
- **Limite de km mensal** (ex.: 7.000 km): avisos aos 5.000 e aos 6.500 km, mostrando quanto falta, o custo do km excedente e a previsão de quando o limite será ultrapassado. No fim do mês, o app calcula o valor excedente de cada motorista para a locadora conferir e cobrar.
- **Troca de óleo:** o aviso vai ao motorista e insiste para ele agendar. Se ele passar de 500 a 1.000 km do prazo, ou de 5 a 7 dias, o alerta vai para o administrativo da locadora.

### 2.4 Pagamento semanal (Pix por fora do app)
- Lembrete um dia antes e no dia do vencimento, informando que sem pagamento o carro pode ser bloqueado.
- O motorista paga por Pix e **anexa o comprovante** no app.
- Status no painel da locadora:
  - Vermelho: não pagou
  - Amarelo: comprovante enviado, aguardando conferência
  - Verde: aprovado
- O funcionário confere e aprova ou recusa. Se recusar, volta para vermelho e o motorista recebe o motivo.
- O **bloqueio do carro é manual**, feito pela locadora. O app só alerta.
- Futuro: integração com Pix Cobrança do banco, para a baixa automática. **Não fazer agora.**

### 2.5 Manutenção do carro alugado
- O motorista relata o problema e agenda numa oficina liberada pela locadora. Não existe campo "desgaste ou mau uso" para o motorista.
- Alerta para a oficina e para a locadora.
- A oficina faz o diagnóstico com fotos e manda o orçamento separado em **peças** e **mão de obra**.
- A locadora aprova e **define quem paga**: desgaste fica com a locadora, que depois desconta do proprietário; mau uso fica com o motorista, que recebe o valor no app para pagar.
- Em oficina parceira, a locadora compra as peças de um lojista do app com entrega na oficina, e a oficina cobra só a mão de obra.
- **Carro reserva:** quando o conserto demora, a locadora libera outro carro com vínculo temporário, vistorias e ligação com a OS.

### 2.6 Devolução, troca e fim de contrato
- A locadora faz a vistoria de devolução, com a regra de contestação da Fase 1.
- Ao fim da vistoria, o funcionário marca se o carro precisa de **lavação, higienização ou polimento** e escolhe:
  - **Lavar aqui:** vai para a fila do mecânico.
  - **Enviar ao parceiro:** abre uma OS para a lavação parceira, com pedido de busca.
  - O status fica "em lavação" até ser concluído e depois volta para "disponível".
- **Troca de veículo:** devolução e retirada no mesmo atendimento. O contrato continua.
- **Fim de contrato:** a conta do cliente **não é apagada**. Sai só o vínculo com o carro e com a locadora. O app oferece cadastrar um carro próprio, alugar de novo ou ver carros à venda, pedindo autorização para ofertas. Opção clara de excluir a conta (LGPD).

### 2.7 Entrada de veículos de proprietários parceiros
- Os carros pertencem a proprietários parceiros e ficam com a locadora por procuração.
- Aba "Entrada de veículo": vistoria inicial e anexo de 3 documentos: **documento do veículo**, **documento do proprietário** e **procuração**.
- A IA lê e compara **nome, CPF, placa e RENAVAM**. Se algo não bater, o carro fica **bloqueado** com um aviso grande explicando a inconsistência. A locadora pode desbloquear, e o app registra **quem desbloqueou e quando**.

### 2.8 Perfil do proprietário (só consulta)
- O proprietário cria uma conta no app e vê **apenas os seus carros** e o extrato.
- **Sem localização, sem dados dos motoristas e sem dados da operação.**
- Extrato semanal: aluguel da semana (valor fixo por carro, ex.: R$ 650 a R$ 700), menos a comissão da locadora, menos as manutenções e, quando houver, menos a taxa fixa periódica. No fim, o **valor líquido**.

### 2.9 Configurações da locadora
- O administrador informa o valor semanal de cada carro, o limite de km, o custo do km excedente, a comissão e a taxa fixa do proprietário.

---

## FASE 3: Funções de Órgão público (Polícia Militar de Blumenau)

Frota de 60 viaturas em rodízio entre mais de 900 policiais. Hoje a manutenção é só corretiva, e as viaturas ficam de 30 a 60 dias paradas esperando a liberação da manutenção por licitação.

### 3.1 Perfis
- O policial pode ter **2 perfis separados**:
  - **Pessoal:** nome e CPF, para usar o app como cliente comum.
  - **PM:** nome e número de registro, só para as viaturas.
- Um perfil não vê nada do outro. Quando o policial sai da corporação, o comando desativa só o perfil PM.
- **O comando cadastra os policiais** por planilha (importação em lote). Cada policial recebe um convite para ativar o acesso e criar a senha.
- Guardar só o necessário: nome, registro e CPF.

### 3.2 Tela do policial (bem simples)
- **Retirar viatura:** escaneia o **QR code da viatura** (ligado à placa e ao modelo), faz uma vistoria rápida e informa o km.
- **Relatar problema:** barulho, luz no painel, pneu e outros.
- **Botão PANE:** liga direto para o mecânico do batalhão e registra o chamado com a viatura, a localização do GPS e o horário. O chamado aparece em vermelho no quadro do mecânico. O número de contato pode ser alterado pelo comando.
- **Entregar viatura:** vistoria e km. O vínculo de turno se encerra.
- Viatura em manutenção **não pode ser retirada** pelo QR code.

### 3.3 Tela do mecânico do batalhão (um único mecânico)
- **Quadro kanban** com todas as viaturas, em que cada placa é um cartão:
  - Verde: em condições
  - Amarelo: manutenção próxima
  - Vermelho: em manutenção ou parada
  - Cinza: aguardando liberação (licitação)
- **Vistorias diárias:** lista por viatura e por turno, com o policial, as fotos, o km e o relato. Os relatos com problema ficam no topo.
- **Manutenções futuras:** agenda com a data prevista e a **data em que o pedido precisa ser feito**.
- Ele diagnostica, resolve na oficina do batalhão ou **encaminha**, e é quem cuida de todos os pedidos de manutenção.
- Ao encaminhar, gera um diagnóstico completo (fotos, vídeo e lista de peças) para lançar no sistema de licitação. O app **não substitui a licitação**.

### 3.4 Preventiva antecipada (principal função para a PM)
- Para cada item (ex.: correia dentada aos 80.000 km), o app calcula **pela média de km por dia** a data em que a viatura vai chegar a esse km.
- Dessa data ele desconta o **prazo de liberação** configurado pela PM (ex.: 60 dias) e avisa o mecânico na hora de fazer o pedido. Assim a manutenção já está liberada quando chegar a hora.

### 3.5 Painel do comando (só consulta, sem aprovações)
- Resumo da frota em números, por status.
- **Tempo parado** por viatura e em qual etapa ela travou.
- **Previsão anual** de manutenções e custo estimado, para pedir a verba ao governo.
- Cadastro de policiais (planilha), ativação e desativação de perfis e contato do mecânico.
- Busca por viatura + data + hora.
- Prontuário e custo total de cada viatura.

---

## Pendências (não programar agora)
- Integração Pix Cobrança para a baixa automática dos pagamentos.
- Periodicidade da taxa fixa do proprietário (mensal ou trimestral): confirmar com a Car Locações.
- Autorização formal por escrito da PM para usar o nome dela na divulgação.
- Contratação da PM por órgão público (dispensa ou outro formato): verificar.
