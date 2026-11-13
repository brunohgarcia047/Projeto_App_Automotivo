# Especificação do App Automotivo (versão beta)

Documento para o desenvolvimento no Claude Code. Organizado por assunto. Nome do app ainda não definido. Tudo aqui é a primeira versão, para testar e ajustar.

## 1. Visão geral

App web que conecta donos de veículos a prestadores automotivos (oficinas, lavação, estética, lataria e pintura, auto elétrica, pneus, som e insulfilm, ar-condicionado, guincho, postos, despachante, vistoria), listados por proximidade, avaliação, preço e patrocínio. Funciona como um "iFood automotivo" e, para os prestadores, como ferramenta de gestão, agendamento, marketing e captação de clientes.

Perfis do app:

- Cliente (dono do veículo, CPF ou CNPJ)
- Prestador de serviço (com funcionários)
- Parceiro B2B (vende só para prestadores)
- Vendedor de veículos (particular ou garagem)
- Empresa de vistoria
- Administrador

Pagamentos via Mercado Pago no início; gateway próprio no futuro.

## 2. Cliente

- Explora o app livremente; cadastro enxuto.
- Vistoria inicial gratuita feita pelo próprio cliente no app (fotos, vídeo e checklist) gera o prontuário do veículo. No primeiro serviço em um parceiro, o prestador faz nova vistoria e as duas ficam guardadas.
- Km semanal por foto do painel e digitada, com estimativa automática por média. Sem rastreador.
- Histórico de serviços no app valoriza o carro na revenda.
- Ícone ou mascote mostra quanto o cliente já economizou e se está perto de um benefício.
- Aba de favoritos: oficinas e prestadores favoritos para solicitar serviços, acompanhar agendamentos e ver promoções.

## 3. Grátis x Premium e benefícios

- Grátis: todas as funcionalidades principais; recebe só promoções criadas pelos prestadores; paga juros no parcelamento.
- Premium (exemplo R$ 20/mês): promoções melhores, juros menores ou zero, promoções criadas pelo app.
- Promoção de prestador vai primeiro por notificação ao Premium e, se não vender em algumas horas, aparece para o grátis.
- Pontos são só métrica interna (lucro que cada cliente gerou), invisíveis ao cliente.
- O app devolve parte do lucro como benefício: a IA cruza o saldo do cliente com as necessidades da vistoria, encontra parceiros com pouco movimento e negocia o serviço por valor menor. O prestador não sabe que é bonificação. Pagamento ao prestador à vista pelo app ou abatido da comissão futura.
- Cliente da proteção veicular parceira ganha o Premium grátis; o app ganha comissão pelo cadastro e pela mensalidade. A parceira envia o convite do app à carteira dela.
- Indique um amigo: CPF ganha desconto em serviço; CNPJ vendedor de veículos ganha dinheiro por indicação.

## 4. Home do cliente e busca

- Home limpa, com cara de app automotivo.
- Topo: ícones das abas principais (oficinas parceiras, posto mais próximo, seu veículo, seu cadastro).
- Faixa rotativa de anúncios patrocinados com promoções que o cliente pode comprar (lavação, polimento, troca de óleo, posto mais barato).
- Botão vermelho fixo de Emergência: guincho, pane seca, recarga de bateria, troca de pneu no local, chaveiro e mecânico que vai até o cliente. Usa o GPS e o cliente escolhe o tipo de problema.
- Cartão com preços de combustível dos postos perto de casa e do trabalho.
- Lupa de busca com IA: o cliente digita o que precisa (ex.: "trocar pneus"), escolhe o veículo e vê oficinas com orçamentos, sem compromisso. A OS só é criada quando ele toca em "agendar" numa oficina.
- Antes dos orçamentos, o cliente escolhe a linha da peça (original, primeira linha ou genérica).
- Ordem da lista: patrocinadas (só para quem busca aquele serviço), depois próximas de casa e trabalho, depois por avaliação, agenda livre e proximidade. Oficina nova tem selo e posição neutra.

## 5. Identidade visual

- Cores iniciais inspiradas no capacete do Senna (amarelo, verde e azul), sem copiar o desenho. Fundo escuro com amarelo de destaque como ponto de partida.
- Fonte do app (botões, textos, descrições): Montserrat.
- Logomarca: bem racing, fonte itálica com sensação de velocidade, inclinação ou chama.
- Cores, fontes, logo e banners devem ser editáveis pela tela de administrador (tema configurável), sem precisar mexer no código.

## 6. Oficina mecânica e fluxo da OS

A oficina é o modelo base: auto elétrica, ar-condicionado e outros seguem este fluxo.

### 6.1 Cadastro e gestão

- Cadastro criterioso das especialidades (ex.: só câmbio automático, só uma marca, multimarcas) para evitar OS incompatíveis.
- Cada oficina é uma conta com vários usuários; o dono administra.
- Orçamento = peça + margem da oficina (30%) + mão de obra + taxa do app (10%).
- Peça do estoque próprio não pode custar mais que a nova na autopeça.

### 6.2 Fluxo de um serviço

1. Cliente busca o serviço, compara oficinas e agenda (nasce a OS).
2. Oficina aceita ou recusa com motivo obrigatório: sem horário (penalidade só se aparecia disponível), orçamento inconsistente (com justificativa e limite) ou não faz o serviço (exclusão reversível desse tipo de orçamento).
3. Na chegada, cliente e mecânico fazem vistoria (quatro lados, interior, painel).
4. Mecânico confirma peças e serviço.
5. Só com o ok e a entrada do veículo o pagamento é retido no app.
6. Só então as peças são pedidas automaticamente ao lojista.
7. Fim: notificação com fotos; pagamento pelo app; cliente aprova a vistoria de saída ou registra avaria; avaliação de 1 a 5; OS finalizada.

### 6.3 Regras da OS

- Tempo padrão tabelado por serviço, com diagnóstico incluso. Aprovou: paga o tempo cheio. Recusou: paga 2 h de diagnóstico (só em problemas graves).
- Retificação: o mecânico comprova o erro (peça ou serviço errado) e só trabalha após o cliente aprovar a nova OS. Erro simples de cadastro é corrigido sem cobrança.
- Peças raras: o app não encomenda antes; o mecânico negocia com o cliente e justifica o prazo com rastreio.
- OS simples e direta, com asterisco em cada item: explicação padrão do app sobre a peça + explicação do mecânico sobre a falha, com evidência.
- OS corretiva em três grupos: defeito constatado, recomendado trocar junto, opcional.
- Linha da peça (original, primeira linha, genérica) escolhida pelo cliente e ajustável na OS.
- Serviços adicionais: o app consulta o manual pela km e avisa se a troca está próxima; sem venda casada.
- Cronômetro do mecânico (iniciar e terminar), métrica interna; terminar antes recebe o tempo cheio e ganha eficiência.
- Foto da peça antes e depois e notas fiscais anexadas, conforme aceitação.

### 6.4 Ranking, favoritos e comissões

- Ranking por avaliação, aceitação de OS, prazo, agenda atualizada, proximidade e orçamento. A oficina vê seus indicadores.
- Patrocinar exige mínimo de avaliações; patrocinado sempre identificado.
- Comissão: 5% para clientes trazidos pela oficina (tempo indeterminado) e 10% para clientes vindos do app. Taxas cobradas do cliente final.
- Banner com QR code e link por WhatsApp: o cliente se cadastra pela oficina, já a tem como favorita, e a oficina pode lançar o serviço do momento para pagamento pelo app.
- Cada cliente indicado gera um ticket de patrocínio para a oficina, só no início do app.

## 7. Painel padrão do prestador

Programado uma vez e usado por todos os prestadores; cada categoria liga ou desliga as abas que fazem sentido (ex.: guincho sem estoque). Testar depois o que serve para cada uma.

### 7.1 Home do prestador

- Quadro tipo kanban, pensado para ficar aberto no computador ou numa TV da oficina.
- Colunas: aguardando aprovação da OS, em andamento, prontos e em atraso.
- Cada cartão mostra o tempo padrão e o tempo decorrido; fica amarelo perto do prazo e vermelho quando atrasa (alimenta a coluna de atrasados).
- Patrocínios de marcas e fornecedores B2B (ex.: Motul, distribuidoras, equipamentos).

### 7.2 Estoque e inventário

- Lista de itens: nome, código, marca, linha da peça, quantidade, custo, preço de venda, busca e filtro.
- Adicionar item: manual ou por código de barras; insumos a granel por litro.
- Entrada automática das peças compradas pelo app, com nota; saída automática ao usar na OS.
- Alerta de estoque mínimo com promoções das autopeças parceiras.
- Fazer inventário: contagem física comparada ao sistema, mostrando diferenças.

### 7.3 Funcionários

- Lista da equipe: nome, foto, função, ativo.
- Cadastro: a oficina toca em "cadastrar funcionário" e gera um QR code; o funcionário escaneia, baixa o app e já cai no cadastro daquela oficina (nome, CPF, celular).
- Permissões definidas pelo dono para cada funcionário. Ex.: mecânico-chefe pode aprovar retificação de OS; auxiliar não pode.
- App do funcionário: OS encaminhadas a ele, cronômetro, vistoria dos veículos, retificação ou OS complementar. Tudo vai para o perfil da oficina e depois ao cliente.
- Produtividade pelo cronômetro, histórico e fotos por funcionário, ponto e folha com comissão opcional.

### 7.4 Faturamento e financeiro

- Painel do mês: entradas, saídas, lucro e valores a receber.
- Contas a receber das OS pagas pelo app, com data de crédito e botão de antecipação.
- Contas a pagar (aluguel, luz, água, peças, fornecedores) com aviso de vencimento.
- Nota fiscal de serviço emitida automaticamente ao fechar a OS; notas das peças guardadas.
- Comissões do app por serviço (5% e 10%).
- Relatórios para o contador e gráficos dos períodos de maior e menor venda.
- Quando houver horário fraco, o app sugere uma promoção (ex.: "terças de manhã vazias, criar promoção de troca de óleo?") e a oficina cria com um toque.
- Aba contábil: a definir depois de conversar com o contador.

### 7.5 Serviços prestados e histórico

- Lista de OS finalizadas com busca por placa ou nome.
- Ficha da OS: vistorias, fotos, peças com notas, retificações e tempo.
- Histórico por veículo pela placa.
- Garantias com prazo, aviso de vencimento e "OS de garantia" ligada à original, sem cobrança.
- Aviso de retorno: cliente perto da próxima revisão ou troca de óleo.

### 7.6 Compras (peças e equipamentos)

- Catálogo das autopeças parceiras por carro, ano e motor, com as três linhas, preço, prazo e loja; comparação lado a lado.
- Pedido automático pela OS e pedido manual para estoque; acompanhamento até a entrega; devoluções com foto.
- Sem comissão nas compras do prestador.
- Equipamentos: fornecedores vendem e patrocinam. O app mostra o retorno de cada equipamento com dados reais da região (ex.: máquina de câmbio automático de R$ 25 mil, 40 buscas desse serviço em 3 meses, se paga após X trocas), funcionando como representante de vendas.

### 7.7 Fornecedores de serviço

- Lista de parceiros (retíficas, recondicionadores, ar-condicionado, auto elétrica) com especialidade, avaliação de outras oficinas, prazo e distância; favoritos.
- Pedido ligado à OS do cliente, com fotos e orçamentos; prazo somado ao da OS.
- O parceiro emite nota à oficina, que coloca sua margem; o valor entra na OS e o app cobra comissão uma vez só.
- Conversa por chat, ligação ou WhatsApp liberado.

### 7.8 Avaliações e reputação

- Cliente avalia ao fechar a OS: 1 a 5 estrelas com notas por atendimento, preço, prazo e qualidade, comentário e fotos. Só quem fez o serviço pelo app.
- Oficina responde publicamente e pode contestar com provas; o administrador decide.
- Painel de reputação com média, indicadores e dicas; selos (oficina nova, entrega no prazo, top avaliada).
- Prestador avalia o cliente (visível só a prestadores) e avalia outros prestadores parceiros.

### 7.9 Divulgação e patrocínio (ideias em estudo)

- Tipos: topo da lista de oficinas e faixa da Home, entre outros.
- Cada campanha define o que oferta (desconto na hora, produto, serviço) e a duração ou um limite de vendas.
- Promoção rápida: lote limitado para fazer caixa (ex.: 100 trocas de óleo).
- Cobrança: topo da lista quando o cliente abre o perfil, com orçamento diário; faixa da Home por visualização. Avaliação continua pesando.

## 8. Categorias de prestadores

### 8.1 Regras gerais

- Duas camadas: aba do cliente final e aba de parceiros dos prestadores (B2B), visível só aos prestadores.
- Parceiros que vendem só a prestadores (retíficas, ferramentas, representantes, óleo a granel) não pagam comissão; plano de mensalidade a definir.
- Aba Outros: prestador alternativo (engate, GNV, lava-rápido móvel) informa categoria, serviços e valores; a IA cria a categoria e o administrador aprova antes de ficar visível.
- Chat ou ligação entre cliente e prestador para imprevistos.

### 8.2 Lavação e estética

- Cadastro com CNPJ, endereço e fotos; estoque, clientes e custos fixos; preço sugerido por região via IA.
- Vistoria obrigatória na entrada; o lavador registra procedimentos que o carro precisa para gerar cupons de retorno.
- Cupons para levar clientes aos dias fracos (pico de quinta a sábado).
- Catálogo de serviços explicando o benefício prático de cada um.

### 8.3 Pneus e alinhamento

- Pneu vendido pela loja que instala; combos por aro e tipo de veículo; medida sugerida pelo modelo; data de fabricação no estoque.
- Alertas preventivos pela vistoria; encaixe sem agendamento; OS fechada sem venda casada.

### 8.4 Som e insulfilm

- Cadastro separado por especialidade.
- Insulfilm com preço por porte do veículo, área do carro e tipo de película; aviso da transparência legal.
- Som com catálogo de produtos e tempo fechado por serviço; garantia no histórico.

### 8.5 Lataria e pintura

- Pequeno reparo: preço tabelado (pincel, polimento, micropintura, uma peça, banho de tinta).
- Médio reparo: fotos e vídeo guiados e leilão de orçamentos das latoarias próximas.
- Grande reparo: vistoria presencial, sem leilão.
- Faixa de valor com teto; aumento só com foto ou nota de peça.
- Pagamento retido desde o início e liberado no final. Se estourar o prazo mais tolerância, recebe só as peças comprovadas (legalidade a verificar).

### 8.6 Auto elétrica e ar-condicionado

- Seguem o modelo da oficina: peças cadastradas + valor da hora por serviço.
- Ar-condicionado com serviços preventivos (higienização, filtro, carga de gás) e lembretes; aparece também como parceiro das oficinas.

### 8.7 Emergência e guincho

- Guincho como Uber: preço tabelado com adicionais (noite, fim de semana, feriados) e tarifa dinâmica calibrada.
- Cliente vê guinchos com proximidade e valor, escolhe o destino (oficina ou casa); o guincheiro recebe a corrida com endereço, destino, km e ganho, e tem um tempo para aceitar.
- Pagamento retido até a entrega; vídeo na coleta e na entrega. Cancelamento a definir.

### 8.8 Postos e eletropostos

- Mapa com parceiros, postos e pontos de recarga.
- Posto atualiza o preço diariamente; sem comissão no litro, paga patrocínio; comissão só em serviços.

### 8.9 Despachante

- Cadastro com tabela de preços por serviço; aparece como sugestão; o app cobra pequena comissão.

### 8.10 App do vistoriador

- Para empresas de vistoria parceiras: cautelar, vistoria condicionada e de transferência.
- Agenda de pedidos, checklist guiado com fotos obrigatórias, laudo na hora enviado às partes.
- Cautelar aprovada dá o selo Certificado; laudo salvo no prontuário; financeiro com comissão do app.

## 9. Venda de veículos

### 9.1 Vendedores

- Particular (CPF): anuncia grátis; quem já usa o app tem o histórico do carro e pode pedir a cautelar para o selo Certificado. O app ganha comissão na venda, na cautelar e nos serviços sugeridos para valorizar o carro.
- Garagem (CNPJ): cadastra o catálogo; paga só pelos anúncios (ex.: até 10 por mês grátis, acima disso pago); fecha a venda e o financiamento na própria loja, sem o app.
- Fotos-modelo padrão (frente, traseira, laterais, painel, interior, estofamento).
- O app mostra uma faixa de valor estimada e dicas para valorizar; o preço final é do vendedor.

### 9.2 Busca e tipos de anúncio

- Lupa por modelo, filtros (ano, modelo, km) e seleção por classificação.
- Certificado: cautelar aprovada com selo verificado, fotos no padrão, histórico de serviços no app e contato.
- Bom estado: anúncio padrão com declarações do dono, aviso "informações declaradas pelo vendedor" e oferta de cautelar para subir a Certificado.
- Oportunidade de repasse: o vendedor marca os defeitos numa lista pronta e o app mostra o custo estimado de cada reparo nos parceiros, para o comprador calcular a margem.

### 9.3 Chat e vistorias

- Negociação por chat interno, com aviso anti-golpe; proposta de preço por mensagem.
- Com garagem, a conversa começa no app e o comprador pode ir ao WhatsApp por um botão.
- Vistoria condicionada: direito do comprador; empresa parceira; os dois deixam o valor retido; aprovado paga o comprador, reprovado paga o vendedor; desistência após aprovação perde só a vistoria. Se o vendedor recusar, o app mostra os riscos e o comprador decide.
- Avaliação na oficina de confiança: o comprador escolhe a oficina e pede que o vendedor leve o carro; preço tabelado de 1 hora + scanner, pago pelo comprador; app fica com 10%.

### 9.4 Fechamento (particular)

1. Visita agendada pelo app e negociação.
2. Despachante (intenção de venda) e cartório.
3. Nenhum dinheiro retido antes do cartório. Lá, o comprador paga pelo app antes de assinar.
4. Os dois confirmam no app com foto do documento e o valor é liberado ao vendedor.
5. O comprador recebe indicações de vistoria e troca de placa até a transferência.

### 9.5 Financiamento

- Oferecer financiamento pelo app nas vendas entre particulares, com comissão do banco parceiro (modelo semelhante ao da OLX com Santander e Safra). Regras de correspondente bancário a verificar.

## 10. Tela de administração

1. Painel geral: clientes, prestadores, OS do dia, faturamento, comissões, Premium, gráficos.
2. Aprovações: cadastros, categorias da aba Outros, pedidos de patrocínio.
3. Disputas: contestações, avarias, atrasos, estornos, golpes.
4. Benefícios: pontos internos e central de negociação com parceiros ociosos sugeridos pela IA.
5. Regras e taxas: comissões, preço do Premium, tempos padrão, adicionais do guincho, limite de anúncios das garagens.
6. Patrocínio e anúncios: campanhas, rendimento, espaços da Home por perfil.
7. Aparência: cores, fontes, logo e banners.
8. Métricas de qualidade: ranking, eficiência, retificações frequentes, alertas de serviço desnecessário.

## 11. Em aberto

- Nome do app.
- Aba contábil (depende do contador) e parte legal.
- Valores de comissões, mensalidades e patrocínio (conversa de finanças).
- Cancelamento do guincho e pior caso da lataria.
