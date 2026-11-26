# Histórico do Projeto - App de Serviços Automotivos

Este arquivo registra o entendimento do projeto, o histórico de desenvolvimento, decisões tomadas, ideias e melhorias. Deve ser atualizado a cada sessão de trabalho.

Fonte de referência: `Especificacao_App_Automotivo_v9.pdf` (versão beta reorganizada por assunto, 11 seções; substitui as versões 6 a 8; também em .md). As versões anteriores estão no histórico do Git.

---

## 1. Resumo do entendimento (leitura de 2026-11-10)

### O que é o produto

Plataforma web que conecta donos de veículos a prestadores de serviço automotivo, no estilo "iFood dos serviços automotivos". A ideia evoluiu para uma **plataforma de gestão e manutenção preventiva do veículo**, cruzando dados de cliente, oficina e autopeça com inteligência.

### Perfis de usuário

| Perfil | Papel |
|---|---|
| Cliente | Dono do veículo. Usa de graça ou como Premium. |
| Prestador de serviço | Oficinas, lavação, estética, guincho, som/insulfilm, pneus, vistoriador credenciado etc. |
| Autopeça | Vende para cliente final (com comissão) e para prestadores (sem comissão na venda). |
| Empresa de proteção veicular (parceira) | Parceria por comissão. Clientes dela ganham Premium gratuito. |
| Parceiros B2B | Camada visível só a prestadores: retíficas, fornecedores de insumos, ferramentas, grandes marcas. Pagam mensalidade, não comissão. |
| Administrador da plataforma | Tela do desenvolvedor: ranking, revisão de OS, disputas, negociação de benefícios. |

### Princípio de arquitetura

Cada ideia é classificada em:
- **Geral**: vale para o app todo e vira módulo único (cadastro validado, ranking, vistoria entrada/saída, pagamento, avaliação, chat).
- **Por categoria**: muda de formato conforme o segmento e vira **configuração**, não código duplicado (estoque, preço, comissão, pesos do ranking).
- **Específico**: só serve a um segmento (diagnóstico com tempo padrão na oficina, catálogo de benefícios estéticos na lavação).

### Modelo de receita

- **Comissão** sobre a nota final do cliente, cobrada uma única vez, somada ao preço e paga pelo cliente final.
  - 10% para clientes vindos pelo app.
  - 5% para clientes trazidos pela própria oficina (QR code/link), só na oficina de origem, por tempo indeterminado.
  - Comissão por faixas de faturamento (17% a 10%) foi **cancelada**.
- **Patrocínio** para destaque na lista (por posição e período, com qualidade mínima exigida).
- **Premium** do cliente (exemplo: R$ 20/mês): promoções melhores, juros menores ou zero no parcelamento, benefícios de fidelidade.
- **Comissão da proteção veicular** parceira (venda e recorrente sobre a mensalidade).
- **Mensalidade dos parceiros B2B** (níveis a definir).
- Comissão no parcelamento e na antecipação de recebíveis do prestador (via gateway, nunca com dinheiro do app).

### Fórmula do orçamento (proposta atual)

```
Orçamento = peça (autopeça) + margem da oficina sobre a peça (30%) + mão de obra (valor/hora x tempo padrão) + taxa do app (10%)
Exemplo: R$ 100 + R$ 30 + R$ 80 = R$ 210; taxa 10% = R$ 21; total R$ 231
```

### Decisões fechadas por área

**Cliente**
- Cadastro enxuto (nome, contato, veículo). Outros dados só quando necessários.
- Explora o app sem assinar nada.
- Lista ordenável por proximidade, avaliação, preço e patrocinados.
- Vistoria inicial gratuita feita pelo próprio cliente no app (fotos, vídeo, checklist), gerando o prontuário do veículo.
- Km sem rastreador: notificação semanal com foto do painel; estimativa automática quando esquecer; origem de cada registro de km guardada.
- Pagamento via Mercado Pago em módulo isolado (permitir troca de gateway).
- Alertas e ofertas de manutenção por tempo ou km.
- Versão grátis mantém todas as funcionalidades principais.

**Oficina mecânica**
- Fluxo preventivo: cliente solicita, oficina confirma em minutos, agenda bloqueada automaticamente. Demora afeta ranking.
- Fluxo corretivo: cliente escolhe oficina, mecânico diagnostica e abre OS no app com foto/vídeo (data, hora, placa visível). IA sinaliza OS suspeitas para revisão humana.
- Tempo padrão tabelado por serviço (como concessionária). Cliente aprova e paga tempo cheio; se recusa, paga 2 horas de diagnóstico.
- Vistoria de entrada e saída com fotos no app; aceite tácito em 24h com notificação.
- Cronômetro interno por serviço (métrica de produtividade, cliente não vê).
- Estoque: peças entram pela nota fiscal; insumos a granel (óleo em tambor) cadastrados em litros.
- Avaliação 1 a 5 estrelas só por quem concluiu serviço pelo app.

**Autopeças**
- Estoque e preços integrados, preços distintos para CNPJ e CPF.
- Nota fiscal da peça entra automaticamente na OS.
- Orçamentos automáticos comparáveis a partir do estoque e do valor/hora das oficinas próximas de casa e trabalho.
- Integração de estoque começa por planilha/cadastro manual e evolui para API/ERP.

**Lavação e estética**
- Preço sugerido por IA como referência de mercado (dono pode cobrar mais).
- Vistoria obrigatória na entrada; lavador registra procedimentos necessários (alimenta prontuário e cupons de retorno).
- Catálogo de serviços estéticos com explicação honesta de benefício e frequência.
- Cupons para dias fracos (pico é quinta a sábado), pacotes e assinaturas mensais.
- Avaliação por quesito (limpeza, atendimento, pontualidade).

**Guincho**
- Modelo "Uber de guincho": preço tabelado (saída + por km) com adicionais conhecidos (noite, fim de semana, feriado). Tarifa dinâmica com teto (ex.: 1,5x).
- Botão de emergência na home com GPS. Destino pode ser oficina ou casa.
- Pagamento retido no gateway até a entrega (vídeo na coleta e na entrega).
- Fundador vai conversar com 2 ou 3 guincheiros antes de fechar essa aba.

**Pneus e alinhamento**
- Loja vende e instala o pneu. Medida sugerida pelo catálogo de compatibilidade. Estoque guarda data de fabricação.
- Serviços curtos, vagas por elevador, encaixe e fila.
- Descarte correto ligado à reciclagem entre parceiros B2B.

**Som e insulfilm (adendo v7)**
- Insulfilm: preço por tipo de veículo e qualidade da película; app avisa transparência permitida por lei; estoque em rolos por metro.
- Som/alarme/acessórios: produto mais instalação, com compatibilidade por modelo.
- Vistoria de entrada com fotos do interior. Garantia de peça e instalação no histórico.

**Ranking**
- Soma de pontos: avaliação (peso maior), proximidade de casa/trabalho, agenda aberta, orçamento (peso menor), aceitação de OS, prazo, cancelamentos, disputas, consistência de vistorias, tempo de resposta.
- Patrocinadas no topo com etiqueta "Patrocinado" e qualidade mínima.
- Oficina nova: selo, posição neutra, campanha nos primeiros 30 dias.
- Prestador vê indicadores e dicas, mas não a fórmula nem os pesos.

**Agendamento e especialidades**
- Cadastro criterioso do que o prestador faz e não faz (marcas, sistemas, tipo de veículo). App só gera pedido para compatíveis.
- Recusa sempre com motivo obrigatório: sem horário, orçamento inconsistente ou não faz o serviço. Motivos legítimos não penalizam.

**Transparência da OS**
- OS com asterisco em cada item: texto padrão do app (o que a peça faz) mais explicação do mecânico (por que falhou, com foto/medição).
- OS corretiva em três grupos: defeito constatado, recomendado trocar junto, opcional.
- Semáforo do manual: verde (na hora), amarelo (perto), vermelho (longe do intervalo, exige evidência, não bloqueia).
- Foto antes/depois e nota fiscal em toda troca de peça. OS fechada antes de ir à oficina; extras só por OS complementar aprovada.
- Código de boas práticas aceito no cadastro. Monitoramento por padrão ao longo do tempo, educar antes de punir.

**Benefícios e fidelidade**
- Pontos internos invisíveis ao cliente (métrica de lucro líquido gerado). Cliente vê ícone/mascote e resumo de economia.
- Benefício inteligente: IA cruza saldo do cliente com necessidades da vistoria e negocia serviço com parceiro ocioso. Prestador não sabe que é benefício.
- Reserva (provisão) separada do lucro distribuível.

**Captação**
- Proteção veicular parceira convida a carteira (Premium grátis).
- QR code por oficina (cliente entra como indicação, oficina vira favorita, comissão 5%).
- WhatsApp com mensagem pronta, redes sociais por região, concessionárias, indique um amigo.
- Tickets de patrocínio por cliente indicado válido (benefício só do início).
- Frota: fase posterior.

**Venda de veículos (fase posterior)**
- Score do veículo (Excelente / Bom / Ruim ou nomes mais neutros) ligado a laudo cautelar, km e histórico no app. Valores sempre como "estimativa" com referência Fipe.
- Segurança: cadastro rigoroso, prova de vida, checagem de restrições, chat interno, compradores verificados.
- Escrow via provedor regulado, nunca dinheiro guardado pelo app. Depende de validação jurídica.

### Ordem de construção sugerida (seção 21 da spec)

1. Cliente, cadastro do veículo e histórico
2. Prestadores com agenda, ordem de serviço e perfil
3. Autopeças com estoque e preço
4. Motor de manutenção e orçamento automático
5. Motor de campanhas e inteligência
6. Score do veículo
7. Venda verificada e, por último, escrow

### Plano de lançamento

- **Fase 1**: parcerias porta a porta; app implantado nas oficinas só como ferramenta de gestão (piloto regional, gestão gratuita, oficinas pioneiras com selo).
- **Fase 2**: cadastro dos clientes pelas oficinas via QR code e WhatsApp.
- **Fase 3**: lançamento completo.
- **Fase 4**: revisão dos benefícios temporários (tickets).
- Ordem das próximas conversas de planejamento: estrutura do app, depois faturamento e finanças, depois marketing e lançamento.
- Pesquisa de mercado com questionário por segmento antes de apresentar a solução.

### Módulos identificados

- Motor de manutenção (manuais técnicos, regras por modelo, km e tempo)
- Motor de orçamento automático
- Motor de campanhas e inteligência
- Gestão do prestador (mini-ERP: agenda, clientes, OS, estoque simples, faturamento)
- Painel de inteligência para oficina e autopeça (dados agregados)
- Pagamento (módulo isolado, Mercado Pago inicial)
- Vistoria (entrada, saída, inicial pelo cliente, cautelar)
- Chat e ligação internos
- Ranking
- Administração / tela do desenvolvedor

### Principais pendências em aberto (resumo da seção 22)

- Base de cálculo da taxa de 10% e se a margem de 30% é fixa ou em faixa.
- Fonte e licença dos manuais técnicos, tabela de tempo padrão, catálogo de compatibilidade de peças e valores Fipe.
- Desenho fiscal (NF-e, NFS-e, notas encadeadas) com contador; contador responsável (CRC) antes de oferecer contabilidade oficial.
- Validação jurídica: proteção veicular, venda casada, coordenação de preços, LGPD, termos de uso, escrow.
- Provedor de antecipação e parcelamento, estorno e inadimplência.
- Escopo mínimo do mini-ERP.
- Lista de especialidades por categoria (começar pela oficina).
- Pesos do ranking por categoria e raio de "próxima".
- Preço do Premium, plano anual, limites de promoções do grátis.
- Tela do desenvolvedor e painel de métricas do prestador.
- Guincho: tarifas, cancelamento, cadastro do guincheiro.
- Política de cancelamento e no-show.
- Tabela única de comissões por tipo, porte, origem e volume.

### Abas ainda não detalhadas na spec

Guincho (andamento e tela do guincheiro), som e insulfilm (parcial, v7), latoaria e pintura, vistoria, despachante/placas, auto elétrica, home e busca do cliente, vistoriador (laudo cautelar), avaliações e reputação, administração, painel de métricas do prestador, frotas, venda de veículos em profundidade.

---

### Adendo v8 (leitura de 2026-11-11): seções 24 a 34

- **24. Princípio geral**: o app é intermediador. Conecta, organiza, registra provas, retém pagamento via recurso do gateway e medeia disputas. Escolha técnica da peça, diagnóstico, serviço e garantia são do prestador. Textos sempre como estimativa/sugestão.
- **25. Som e insulfilm** (fechado por ora): cadastro por especialidade (só som, só insulfilm, ambos). Insulfilm por porte (compacto, sedã, SUV, picape, van...) × área (laterais, traseiro, para-brisa faixa/inteiro, teto solar) × película; tempo padrão por porte; aviso da transparência legal por vidro; casos fora do padrão sob consulta. Som: modelos, estoque, peças e tempo padrão por serviço.
- **26. Lataria e pintura** (fechada por ora): **pequeno reparo** tabelado (pincel, polimento, micropintura, pintura de peça, banho de tinta); **médio reparo** por **leilão reverso** (fotos e vídeo obrigatórios, latoarias respondem com faixa e teto); **grande reparo** com avaliação presencial gratuita, sem leilão. Seguradora fora por enquanto. Aumento só com justificativa e prova. Pagamento retido do início ao fim, sem etapas. Atraso pesa no ranking; se estourar prazo + tolerância, oficina não recebe a mão de obra (validar com advogado). Peças pagas direto à autopeça.
- **27. Auto elétrica**: como a oficina, com dois fluxos: instalação de acessório (catálogo com tempo padrão) e corretivo. Avisos: acessório não homologado e garantia de carro novo; exigir fotos da fiação. Aparece junto com som/acessórios na busca.
- **28. Parceiros entre prestadores**: todo prestador aparece na aba de parceiros dos outros.
- **29. Qualidade das peças**: linhas original / primeira linha / econômica / usada (rastreável). Classificação vem do catálogo da autopeça. Cliente escolhe a linha **antes** de ver as oficinas (todas calculadas na mesma linha). Dentro da OS, antes da aprovação, pode trocar a linha de cada peça; depois exige nova aprovação. Só aparece linha com estoque. Garantia junto do preço. Item de segurança com linha econômica gera aviso, sem bloquear.
- **30. Fluxo na oficina**: 1) cliente abre OS, compara e agenda; 2) na chegada faz vistoria (quatro lados, interna, painel); 3) mecânico faz a própria vistoria, as duas ficam lado a lado; 4) mecânico aceita o orçamento confirmando peças; 5) só com ok do mecânico **e** entrada do veículo o pagamento é retido (antes, cancelamento sem custo); 6) só na entrada as peças são encomendadas. **Retificação**: correção simples (peça incompatível) com prova, cliente aprova a diferença, sem cobrança; se recusar, leva o carro e o valor volta inteiro. Diagnóstico de verdade: 2 h de tempo padrão. Confirmar ano/versão com documento ou chassi.
- **31. Aba Outros**: cadastro flexível de nichos; campos básicos (nome, preço fixo/hora/orçamento, incluído, tempo, área, fotos, garantia); IA propõe campos extras e evita duplicatas; toda categoria passa pelo administrador (em análise / mais dados / aprovado, 2 dias úteis); serviços regulados exigem licença.
- **32. Ideias de novos prestadores**: lista para o futuro (motos, suspensão, injeção, escapamento, vitrificação, chaveiro, socorro mecânico, leva e traz, GNV, PCD, carro reserva...).
- **33. Riscos de responsabilidade**: escrow/retenção, antecipação, IA/semáforo, catálogo de compatibilidade, Fipe, vendedor verificado, mão de obra não paga, mediação, punição por algoritmo (exigir revisão humana), proteção veicular, garantia B2B, aba Outros. Tudo para advogado e contador antes do lançamento.
- **34. Pendências atualizadas**: próximos prestadores (ar-condicionado, vidraceiro, despachante, martelinho, cautelar); critérios dos níveis de lataria; peça comprada fora do app; carro parado meses; cancelamento após entrada e deslocamento do guincho; home/busca, tela do dev, métricas do prestador, frotas, venda de veículos, avaliações, finanças, marketing, questionário; diferencial dos auto centers; validações jurídicas, fiscais e LGPD.

## 2. Observações do Claude na leitura inicial

Pontos que notei e que podem merecer esclarecimento:

- **Possível inconsistência de texto na seção 8**: diz "a margem do app sobre peças é de 30%", mas no restante do documento os 30% são a margem da **oficina** sobre a peça e a taxa do **app** é 10%. Parece erro de redação.
- **Dupla comissão na autopeça**: a seção 5 diz que a autopeça paga comissão ao vender para o cliente final, e a seção 15 diz que a comissão é cobrada uma única vez na nota final. Vale confirmar se a venda direta da autopeça ao cliente (sem oficina) segue a mesma regra de 10%.
- **O PDF sugere salvar o conteúdo como SPEC.md ou CLAUDE.md**. Converter o PDF para markdown na pasta do projeto facilita consultas futuras e evita reler 17 páginas a cada sessão.
- **Nenhuma decisão de stack técnica** aparece na spec (linguagem, framework, banco, mobile x web). Precisa ser definida antes de começar a codificar.

---

## 3. Histórico de desenvolvimento

| Data | O que foi feito |
|---|---|
| 2026-11-10 | Leitura completa da especificação (v6 + adendo v7). Criação deste arquivo com o resumo do entendimento. Nenhum código ainda. |
| 2026-11-10 | Instalação do Git e do GitHub CLI. Repositório git iniciado na pasta do projeto, com `.gitignore` e `.gitattributes` (PDF e imagens como binários). Repositório privado criado no GitHub: https://github.com/brunohgarcia047/Projeto_App_Automotivo. Branches `main` e `desenvolvimento` enviadas. |
| 2026-11-10 | **Primeira versão do app web (v0.1)**. Instalação do Node.js 26. Criação do app em `app/` com Next.js 16, React 19, TypeScript, Tailwind 4 e SQLite embutido no Node (sem instalar banco). Telas: entrada por perfil, cadastro de cliente, painel do cliente, cadastro de veículo, prontuário (km, vistoria inicial, alertas de manutenção com semáforo, histórico), busca de prestadores (filtro por categoria, ordenação, patrocinados no topo), perfil do prestador com tempos padrão, solicitação de serviço (preventiva/corretiva, origem app/QR), detalhe da OS do cliente (aprovar/recusar orçamento, cancelar, avaliar), painel do prestador (confirmar/recusar com motivo, vistoria de entrada, montar orçamento com peças e mão de obra em três grupos, enviar, iniciar, concluir), agenda, admin (métricas, todas as OS, receita, ranking com pontuação). Fluxo completo testado de ponta a ponta. Criados `COMO_RODAR.md` e `iniciar.bat`. |
| 2026-11-11 | **Versão 0.2 a partir do adendo v8.** Linhas de peça (seção 29) com catálogo da autopeça parceira, estimativa por oficina na mesma linha, troca de linha por item ou geral antes da aprovação, aviso em item de segurança. Novo fluxo da OS (seção 30): vistoria do cliente e do mecânico lado a lado com divergências, mecânico aceita orçamento, entrada do veículo retém o pagamento (simulado) e encomenda as peças, cancelamento sem custo antes, retificação com justificativa e prova (correção simples ou diagnóstico 2 h) aprovada ou recusada pelo cliente (estorno). Lataria (seção 26): pequenos reparos tabelados, leilão reverso (chamada, propostas com faixa e teto, escolha vira OS com valor fechado), avaliação presencial. Insulfilm (seção 25): cálculo por porte do veículo × área × película com aviso da transparência legal; serviços de som e de auto elétrica no catálogo (seção 27), sobreposição elétrica/som na busca. Parceiros entre prestadores (28). Aba Outros (31) com fila de revisão do admin e bloqueio de regulado sem licença. Prazo de entrega por OS e penalidade de atraso no ranking. Textos de "estimativa" e intermediador (24). Banco recriado automaticamente quando a estrutura muda. Tudo testado de ponta a ponta. |

---

## 4. Ideias e melhorias

Registrar aqui ideias novas, com data e status (ideia / em avaliação / aprovada / descartada).

| Data | Ideia | Status | Observação |
|---|---|---|---|
| 2026-11-10 | Converter o PDF da spec para SPEC.md na pasta do projeto | ideia | Facilita o trabalho com o Claude Code |
| 2026-11-10 | Criar a tabela "geral / por categoria / específico" de cada decisão (pendência da própria spec) | ideia | Vai guiar a modelagem dos módulos e configurações |
| 2026-11-10 | Cobrar 2 horas de diagnóstico quando o cliente recusa o orçamento corretivo (hoje só aparece o aviso) | ideia | Precisa do módulo de pagamento |
| 2026-11-10 | Fotos e vídeo nas vistorias (hoje é checklist) | ideia | Precisa de armazenamento de arquivos |
| 2026-11-10 | Notificações (confirmação em minutos, aceite tácito em 24 h, foto semanal do painel) | ideia | Hoje o usuário precisa recarregar a tela |
| 2026-11-10 | Agenda com horários (hoje é um bloco por dia) e bloqueio por capacidade (elevadores/vagas) | ideia | |
| 2026-11-10 | Pagamento via Mercado Pago em módulo isolado | ideia | Etapa posterior da ordem de construção |
| 2026-11-10 | Autenticação real (senha ou código por WhatsApp) | ideia | Obrigatório antes de qualquer teste com gente de fora |
| 2026-11-11 | Regra de não pagar mão de obra quando prazo + tolerância estoura (seção 26) | em avaliação | Hoje o atraso só pesa no ranking. Depende de validação jurídica. |
| 2026-11-11 | Chat interno entre parceiros e entre cliente e prestador | ideia | A aba Parceiros hoje mostra contato e telefone. |
| 2026-11-11 | IA na aba Outros: propor campos extras e detectar duplicatas por semelhança | ideia | Hoje a checagem é por nome igual. |
| 2026-11-11 | Critérios objetivos de pequeno / médio / grande reparo na lataria | em avaliação | Spec diz que sai do questionário com as latoarias. Hoje o cliente escolhe o nível. |
| 2026-11-11 | Cadastro de peças e estoque pela própria autopeça (tela da autopeça) | ideia | Hoje o catálogo é dado de exemplo. |
| 2026-11-11 | Fotos reais nas vistorias, na chamada de leilão e nas provas de retificação | ideia | Hoje tudo é checkbox ou texto. |
| 2026-11-11 | Prestador cadastra os próprios serviços, tempos padrão e valor da hora (som, insulfilm, lataria) | ideia | Hoje vem do seed. |

---

## 5. Decisões técnicas

Registrar aqui stack, arquitetura, convenções e qualquer decisão de implementação.

| Data | Decisão | Motivo |
|---|---|---|
| 2026-11-10 | Versionamento com Git e repositório privado no GitHub (`brunohgarcia047/Projeto_App_Automotivo`). | Guardar histórico, permitir voltar versões e trabalhar com segurança. |
| 2026-11-10 | Duas branches: `main` (versão estável) e `desenvolvimento` (trabalho do dia a dia). O trabalho acontece em `desenvolvimento` e, quando uma etapa fica pronta e testada, é levada para `main`. | Manter `main` sempre funcional e separar o que está em andamento do que está pronto. |
| 2026-11-10 | Commits com mensagens em português, descrevendo o que mudou. | Facilitar a leitura do histórico. |
| 2026-11-10 | **Stack do protótipo**: Next.js 16 (React 19, TypeScript) + Tailwind 4 + SQLite embutido no Node (`node:sqlite`). Código em `app/`. | Uma só linguagem (TypeScript) para tela e servidor, nada de banco para instalar, roda com um comando. O mesmo código serve de base para um app mobile depois (React Native) e a camada de banco (`src/lib/db.ts` + `src/lib/repo.ts`) é isolada para trocar por Postgres quando precisar. |
| 2026-11-10 | Login do protótipo é um cookie simples sem senha ("entrar como"). | Permite testar as telas de todos os perfis sem fricção. Vira autenticação de verdade antes de qualquer piloto. |
| 2026-11-10 | Regras de negócio como configuração: `src/lib/orcamento.ts` (margem 30%, taxa 10%/5%) e `src/lib/ranking.ts` (pesos). | Segue o princípio "geral / por categoria / específico" da spec: muda-se número, não código. |
| 2026-11-10 | Nomes de pastas, arquivos, variáveis e textos de tela em português. | O dono do projeto não é desenvolvedor; facilita a leitura e a conversa sobre o código. |
| 2026-11-11 | Versionamento do banco do protótipo (`VERSAO_SCHEMA` em `schema.ts`): quando a estrutura muda, o banco local é apagado e recriado com os dados de exemplo. | Evita migrações nesta fase; nada no banco é dado real. Antes de qualquer piloto isso vira migração de verdade. |
| 2026-11-11 | Pagamento "retido / liberado / estornado" é um campo da OS, sem gateway. | Visualizar o fluxo da seção 30 sem integrar o Mercado Pago ainda. O módulo de pagamento continua isolado para a próxima etapa. |
| 2026-11-11 | Leilão reverso vira OS com item do tipo "valor fechado" (o teto da proposta). Aumento só por retificação com prova. | Reaproveita toda a OS (vistorias, pagamento, conclusão, avaliação) em vez de criar um fluxo paralelo. |
| 2026-11-11 | Peças e catálogo ligados a um prestador do tipo autopeça (AutoPeças Central). Só peças com estoque aparecem. | Segue a seção 29: a classificação da linha vem do catálogo da autopeça, não da palavra da oficina. |

---

## 6. Sessão de 2026-11-13: versão 0.3 (spec v9)

A v9 reorganiza a especificação por assunto (visão geral, cliente, grátis x Premium, home e busca, identidade visual, oficina e OS, painel padrão do prestador, categorias, venda de veículos, administração). A v0.3 do app implementa:

- **Identidade visual**: tema escuro com amarelo (inspirado no Senna), fonte Montserrat, logo racing itálico. Cores, fonte, nome, slogan e banner editáveis em Admin > Aparência, com temas prontos e botão restaurar.
- **Home do cliente**: ícones das abas, faixa rotativa de anúncios, lupa de busca por texto livre (palavras-chave), botão vermelho fixo de Emergência, cartão de combustível, mascote com economia, favoritos.
- **Busca**: a OS só nasce ao agendar; linha da peça antes dos orçamentos; ordem com patrocinados (só para quem busca o serviço), proximidade de casa e trabalho, selos.
- **Emergência**: guincho, pane seca, bateria, pneu, chaveiro, mecânico móvel, com tarifa tabelada (adicional noite e fim de semana, teto).
- **Premium e promoções**: promoção do prestador vai primeiro ao Premium por N horas; lote limitado; compra vira OS com desconto; indique um amigo com código.
- **Fluxo da OS**: recusa com regras (justificativa obrigatória no orçamento inconsistente), cronômetro, responsável, estoque próprio baixado automaticamente, passo final em que o cliente aprova a saída ou registra avaria (abre disputa), OS de garantia sem cobrança.
- **Painel do prestador**: kanban (aguardando, andamento, prontos, atraso), funcionários com permissões e produtividade, estoque com inventário, compras com comparação de linhas, financeiro, histórico por placa, avaliações com resposta e contestação, divulgação, aba por categoria (posto, vistoria, lataria).
- **Novos prestadores**: ar-condicionado, postos e eletropostos (preço do dia), despachante (tabela fixa), empresa de vistoria (laudos, cautelar dá selo Certificado).
- **Venda de veículos**: anúncios Certificado, Bom estado e Repasse (custo dos reparos), chat com proposta, vistoria condicionada, avaliação na oficina, passos do fechamento entre particulares.
- **Administração**: painel geral, aprovações (campanhas e categorias), disputas, regras e taxas editáveis (comissões, Premium, guincho, pesos do ranking), aparência, métricas de qualidade.

Decisões técnicas: banco versão 3 (recriado sozinho); regras viram tabela `config` e os valores são lidos na hora; cores viram variáveis CSS no layout; layout raiz sempre dinâmico.

Simplificações que continuam: fotos e vídeos são checkbox, pagamento e antecipação simulados, mapa, chat em tempo real, QR code real, IA real, financiamento, ponto e folha, upload de logo.

---

## 7. Sessão de 2026-11-13: versão 0.4 (Módulo de Frotas)

Fonte: `atualizacao-modulo-frotas.md` (cópia na raiz do projeto). Implementado em três fases, cada uma testada antes da próxima.

**Um único Módulo de Frotas genérico.** O tipo de empresa (locadora, órgão público, empresa com frota) liga os módulos padrão; o administrador do app (Admin > Frotistas) liga ou desliga módulos extras para cada frotista. Plano: mensalidade de uso; Car Locações em teste gratuito; PM gratuita em troca de marketing; personalização fora do padrão é taxa de implantação à parte (campos de plano e condição por frotista).

**Fase 1: núcleo (todos os frotistas)**
- Perfis dentro do frotista: administrador (vê tudo e cria logins) e mecânico (fila, manutenções, lavações e agendamentos; sem financeiro). Papel "comando" (só consulta) para a PM. Estrutura de permissões pronta para novos perfis.
- Inventário com status único (disponível, com usuário, manutenção, lavação, aguardando liberação, bloqueado) que só muda por ações no app, com data, hora e responsável. Prontuário com manutenções, peças, dias parado e custo total; sinal de veículo gastando demais.
- Vínculos contínuo, temporário e por turno com início e fim; busca por placa + data + hora com pasta de documentos (veículo, motorista, contrato, procuração).
- Vistorias de retirada e devolução lado a lado, concordância e contestação com ponto, justificativa e foto; o frotista decide.
- Km com média por dia e preventiva por km; abas Parceiros (vincular ou convidar) e Minha oficina (mesmo módulo das oficinas: estoque inclusive a granel em litros, pedidos de peças); fila do mecânico com Iniciado, Concluído com foto, Encaminhar e encomenda direta de peças que aparece no financeiro do administrador.

**Fase 2: locadora (Car Locações)**
- Entrada do cliente (já é cliente, novo com CNH, ou balcão com link/QR), "Adicionar veículo" com duas opções, placa só aceita se bater com o carro liberado para o CPF, contrato em papel com PDF escaneado que libera o vínculo.
- Pagamento semanal por Pix com comprovante (vermelho, amarelo, verde), lembretes, bloqueio manual; limite mensal de km com avisos e fechamento do excedente; troca de óleo com escalonamento ao administrativo; km semanal e vistoria mensal com lembretes e aviso à locadora, sem penalidade automática.
- Manutenção do alugado: relato, diagnóstico da oficina parceira com fotos, orçamento em peças e mão de obra, locadora define quem paga (desgaste ou mau uso), peças compradas pela locadora com entrega na oficina, carro reserva com vínculo temporário.
- Devolução com lavação (aqui ou parceiro com busca), troca de veículo no mesmo atendimento, fim de contrato sem apagar a conta, autorização de ofertas e exclusão de conta (LGPD).
- Entrada de carros de proprietários: vistoria inicial e 3 documentos; a "IA" (simulada) compara nome, CPF, placa e RENAVAM e bloqueia com aviso grande; desbloqueio registra quem e quando. Perfil do proprietário só de consulta (carros e extrato semanal: aluguel menos comissão, manutenções e taxa fixa).

**Fase 3: órgão público (PM de Blumenau)**
- Policial com dois perfis separados (pessoal e PM), cadastro em lote por planilha, convite com ativação e senha, desativação só do perfil PM.
- Tela simples do policial: retirar por QR code (bloqueia viatura em manutenção, parada ou em uso), relatar problema, botão PANE (contato do mecânico, GPS e horário, vermelho no quadro) e entregar viatura.
- Quadro kanban do mecânico do batalhão (verde, amarelo, vermelho, cinza), vistorias diárias por viatura e turno com problemas no topo, manutenções futuras com data do pedido = data do km previsto menos prazo de liberação, diagnóstico completo para a licitação (o app não substitui a licitação).
- Painel do comando (só consulta): números por status, tempo parado por viatura e etapa, previsão anual de manutenções e verba, prontuário e custo, busca por viatura + data + hora, policiais e contato do mecânico.

Decisões técnicas: banco versão 4; oficina própria é um prestador marcado com o frotista (mesmo módulo das parceiras) e não aparece nas listas gerais; oficina própria aparece com selo e em primeiro lugar para os motoristas do frotista; senha do policial guardada só como hash; km do carro alugado sincroniza entre a conta do cliente e a frota.

Fora do escopo (pendências do arquivo, não programadas): Pix Cobrança com baixa automática; periodicidade da taxa fixa do proprietário (hoje configurável: semanal, mensal ou trimestral) a confirmar com a Car Locações; autorização por escrito da PM para usar o nome na divulgação; formato de contratação da PM por órgão público.
Simplificações que continuam: fotos, vídeos e PDF são nomes de arquivo ou caixas de marcação; leitura de documentos por IA é uma comparação de campos digitados; QR code é o código impresso digitado; GPS é fixo; não há notificações push.

## 8. Sessão de 2026-11-13/14: nova tela de entrada (documento `atualização_pagina.inicial.do.app.md`)

Alterações de textos, ícones e login da tela de entrada, todas concluídas e testadas:

| # | Alteração | Situação |
|---|---|---|
| 1 | Cartão **Cliente**: texto novo, seletor de perfis apagado, botão "Entrar como cliente" abre CPF + senha, link de cadastro mantido | feito |
| 2 | Cartão **Prestador de serviço**: título, texto, seletor apagado, login por CNPJ (salvo no aparelho) + Admin ou Funcionário + nome + senha, link "Sou novo, quero me cadastrar" levando a `/cadastro/prestador` | feito |
| 3 | Cartão **Frotista**: texto, seletor apagado, botão azul "Entrar como Frotista", mesmo login por CNPJ, link para `/cadastro/frotista` | feito |
| 4 | Cartão **Policial** e cartão **Proprietário** retirados da tela. Os dois entram pelo login de Cliente (mesmo CPF) | feito |
| 5 | Proprietário: nova aba "Meus carros na locadora" no perfil do cliente, só aparece para quem tem carro cadastrado por locadora | feito |
| 6 | Policial: aba "Viaturas (PM)" no perfil do cliente, só para policial com convite aceito. Ativação em `/ativar` agora pede o CPF e cria o perfil de cliente com a mesma senha | feito |
| 7 | Cartão **Administrador**: texto apagado, botão mantido | feito |
| 8 | Acessos de teste guardados no seed (`seed-frota.ts`), nunca na tela; senhas listadas em `COMO_RODAR.md` | feito |

Decisões técnicas: banco versão 5 (colunas `senha_hash` em clientes, funcionarios e usuarios_frota; `documento`, `admin_nome` e `admin_senha_hash` em prestadores); senhas só com hash (scrypt); login por CPF/CNPJ comparado só pelos números; arquivo novo `src/lib/acesso.ts` concentra os logins e os vínculos (policial e proprietário por CPF); sessão ganhou `funcionario` opcional para o prestador; funcionário do prestador vê menu reduzido (painel, agenda e financeiro se tiver permissão); Admin do frotista vale para administrador e comando da PM, Funcionário vale para mecânico; formulários de funcionário (prestador) e de usuário (frotista) passaram a pedir senha.

Pendências conhecidas: o funcionário do prestador só tem o menu reduzido, as telas de administrador ainda abrem se ele digitar o endereço (bloqueio de verdade fica para a autenticação final); o texto de topo "Protótipo v0.3 (spec v9)... Não há senha nesta versão." foi mantido por pedido do documento.

## 9. Sessão de 2026-11-16: limpeza dos textos das telas (documento `limpeza-textos-das-telas.md`)

Regra adotada a partir de agora: a especificação explica o comportamento; a tela mostra só o nome objetivo do que o botão faz. Botão = verbo + objeto (1 a 3 palavras), sem explicação entre parênteses.

| Etapa | Resultado |
|---|---|
| Levantamento | `levantamento-textos-das-telas.md` (87 telas, cerca de 230 textos), aprovado pelo usuário |
| Ponto de retorno | commit `cc26d5c` e tag `antes-limpeza-textos` (para voltar: `git checkout antes-limpeza-textos -- app/src`) |
| Entrada e cadastros | 20 trocas: texto de topo com versão/spec removido, ajudas de campo removidas, botões "Criar conta" e "Cadastrar" |
| Cliente | 134 trocas: subtítulos explicativos, regras de pagamento/retificação/garantia, exemplos da spec, botões curtos ("Aprovar saída", "Registrar avaria", "Enviar chamada", "Anexar comprovante") |
| Prestador | 82 trocas: cronômetro/ranking/comissões fora da tela, cartão de patrocínio de exemplo removido, botões "Iniciar", "Concluir", "Registrar entrada", "Serviço pronto", link de indicação virou campo |
| Frotista, PM, Admin e componentes | 150 trocas: legendas de cores, explicação da IA na entrada, "o app não substitui a licitação", fórmula do ranking, avisos "nesta versão" |
| Regras preservadas | `REGRAS.md` novo na raiz, por tela, com o arquivo e a função onde cada regra vive. Nenhum comportamento foi alterado, só texto |
| Testes | `tsc` sem erros; 70 páginas de todos os perfis respondendo 200 após a limpeza |

Textos mantidos por exceção do documento: aviso anti-golpe, "Informações declaradas pelo vendedor", responsabilidade da oficina no orçamento, responsabilidade do prestador na categoria Outros, acessório não homologado, consentimento de ofertas, benefícios do Premium, mensagens de erro, telas vazias de uma linha, alertas com dado real.

Pendências: os comentários de regra junto de cada função ainda não foram escritos no código (as regras estão em `REGRAS.md` com o apontamento do arquivo e da função); ao mexer em cada função, copiar a regra como comentário. Erros de lint pré-existentes (EditorVisual, financeiro do prestador, frota-pm) não são desta sessão.

## 10. Sessão de 2026-11-16: compartilhar por link temporário

- Instalado `cloudflared` (Cloudflare Tunnel, versão 2026.11.0) pelo winget. Não exige conta: o modo "quick tunnel" gera um link `*.trycloudflare.com` que vale enquanto o programa roda.
- Criado `compartilhar.bat` na raiz: sobe o app se a porta 3000 não estiver respondendo, abre o túnel, mostra o link em destaque e o copia para a área de transferência. Fechar a janela desliga o link. Testado: o app respondeu 200 pela internet (o endereço leva até 1 minuto para propagar).
- Guia em `COMO_RODAR.md`, seção "Compartilhar com alguém de fora". Lembrete: o link expõe o app inteiro, inclusive os atalhos de teste sem senha; não divulgar publicamente.

## 11. Sessão de 2026-11-18: novo design (inspirado na imagem de referência AutoFlow)

- Ponto de retorno: tag `antes-novo-design` (para voltar: `git checkout antes-novo-design -- app`; o tema do banco volta por Admin > Aparência > tema "Racing escuro").
- Visual "corporativo claro": fundo cinza-claro, cartões brancos arredondados com sombra suave, vermelho (#e11d2e) como cor de destaque, preto nos blocos de impacto, fonte Inter. Nome do app, botões, textos e funções foram mantidos.
- Tela de entrada: bloco preto de destaque com faixa diagonal vermelha, logo em branco e slogan grande; cartões de login brancos abaixo.
- Barra de topo branca com o botão Sair em vermelho; etiquetas e avisos com cores escuras para ler bem no fundo claro; campos de formulário brancos.
- Tema novo "Corporativo claro (vermelho e preto)" na lista de temas prontos do Admin; os antigos continuam disponíveis. O banco existente foi atualizado com as cores novas; bancos novos já nascem com elas.
- Conferido por captura de tela de entrada, cliente, prestador (painel e OS) e frotista.

## 12. Sessão de 2026-11-18: ferramentas novas no admin (documento `autoapp-admin.html`)

- Ponto de retorno: tag `antes-admin-central`.
- Do protótipo foram trazidas as funções que melhoram o admin sem mexer nas regras do app, tudo com dados reais e no nosso visual: **Central** de pendências por urgência, **detalhe da OS** com divisão do pagamento, **funil e saúde** no Painel geral com busca e filtro de OS, **Disputas** com indicadores, comparativos e contexto por caso, critério de avaliações nas **Aprovações**, **simulador de pesos** no Ranking, **simuladores de OS e de guincho** em Regras e **verificação de contraste** em Aparência.
- Fora de escopo por criar regras novas: planos pagos de oficina, MRR, preço de frota por veículo, garantia de 90 dias, etapas com prazo de disputa, patrocínio por dia. Podem virar uma etapa própria se você quiser definir essas regras.
- Regras e comportamento de cada tela documentados em `REGRAS.md` (seção "Administrador: ferramentas de análise").
- Testado com captura de tela de cada tela e com uma disputa de teste (removida depois).

## 13. Sessão de 2026-11-18: unificação de código repetido

Ponto de retorno: tag `antes-unificacao-codigo`. Nenhuma regra, tela ou função mudou; só o jeito como o código é organizado.

| Item | Antes | Agora |
|---|---|---|
| Vistoria | 2 componentes (`Vistorias.tsx` e `VistoriaFrota.tsx`) com a lista de itens escrita 4 vezes (2 componentes e mais 2 vezes dentro de `actions/cliente.ts` e `actions/prestador.ts`) | 1 componente (`components/Vistoria.tsx`) e 1 lista (`lib/vistoria-itens.ts`). Vistoria de OS usa 6 itens; a de frota usa os mesmos e acrescenta pneus. Cartão, formulário e comparação de divergências são os mesmos nos dois casos |
| Leitura do checklist do formulário | 5 funções iguais em 5 arquivos de ações | `lib/checklist.ts`, com prefixo opcional para a troca de veículo (`ret_`, `dev_`) |
| Tabelas | 21 telas com a tabela e o cabeçalho copiados | `components/Tabela.tsx` (colunas, alinhamento à direita e coluna condicional). 19 tabelas convertidas; 2 sem cabeçalho ficaram como estavam |
| Formatadores | `pct`, `moeda` e contas de dias repetidos em 5 arquivos | `lib/formatos.ts` (`moeda`, `pct`, `diasDesde`, `idadeEmTexto`) |

Como usar nas próximas telas: item novo de vistoria vai em `lib/vistoria-itens.ts`; tabela nova usa `<Tabela colunas={[...]}>`; porcentagem e moeda vêm de `lib/formatos.ts`.

Testes: compilação sem erros; 90 telas de todos os perfis responderam sem erro; campos de cada formulário de vistoria conferidos (OS com 6 itens, frota com 7, troca com `ret_`/`dev_`, mensal com vídeo); vistorias gravadas de verdade pelo cliente, pelo policial, pelo prestador (entrada) e pelo cliente (chegada) com os itens corretos no banco; divergência entre vistorias aparece na tela. Dados de teste removidos (banco de exemplo recriado).

Pendências: ações com abertura repetida (`exigirSessao`), dois cadastros de funcionário (prestador e frotista) e 2 tabelas de vistoria no banco continuam separados de propósito (mexem em login e banco).

## 14. Sessão de 2026-11-18: teste completo com robô
- Pasta `testes/` (robô em Node, dados reais, `estado.json`, `resultados.json`, `RELATORIO.md`). Backup anterior em `backups/app-antes-teste-completo.db`.
- ~640 verificações, ~96% OK; achados reais listados em `testes/RELATORIO.md` (permissões de funcionário no servidor e privacidade do chat são os mais graves). Nada do app foi corrigido ainda.

## 15. Sessão de 2026-11-18: correção dos problemas achados no teste
- Ponto de retorno: tag `antes-correcoes-teste`. Corrigido: permissões do funcionário no servidor (`exigirDono`/`exigirFinanceiro`), chat privado (coluna `para_cliente_id`, adicionada sem apagar dados), taxa negativa/maior que 100%, placa e anúncio duplicados, agendamento no passado, botão "Cliente faltou", tela Perfil do prestador, Catálogo da autopeça, comparador com várias autopeças, busca "insulfilm", coordenadas de mais cidades, selo Certificado em anúncio já ativo, LGPD pausa anúncios. Conferido por `testes/08-correcoes.js` (27 verificações).

## 16. Sessão de 2026-11-19: base de referência de veículos
- Ponto de retorno: tag `antes-base-referencia`. Pacote de `importacao/base-referencia/` instalado em `lib/` (tabelas `ref_*` aditivas, coluna `veiculos.ref_modelo_id`; dados de teste preservados).
- Telas: ficha e pontos de atenção (cliente, prestador na OS, frota, anúncio), escolha do motor, alerta de óleo pelo modelo e pelo tempo, dica de litros/pneus na busca, sugerir correção e registrar defeito na OS, aba Admin "Base de veículos". Conferido por `testes/09-base-referencia.js`.
- Não feito: busca automática por IA (plano em `atualizacao-base-manutencao-ia.md`), anexar comprovante de reparo ao anunciar, lista de defeitos do modelo dentro do repasse. Primeira tarefa do Admin: conferir os itens de compilação (17 pendentes).

| 2026-11-22 | **Balão SAC**: balão fixo em todas as telas (clientes, prestadores, frotistas e visitantes) para falar com o administrador. Caixa de entrada em Administração › Mensagens (SAC), com resposta que o cliente vê no balão, marcar como resolvida e apagar. Tabela `sac_mensagens` criada sozinha (sem recriar o banco). Teste em `testes/sac.mjs` (35 verificações). Número de WhatsApp opcional: `SAC_WHATSAPP` em `app/.env.local`. |

## 2026-11-22 — SAC virou conversa dentro do app
- O balão SAC agora é um chat: o administrador responde pelo campo da tela "Mensagens (SAC)" (sem WhatsApp), o cliente/prestador/visitante vê a conversa no balão e pode responder de volta.
- Visitantes sem login são reconhecidos pelo aparelho (cookie reservado `sac_token`, 90 dias).
- Tabelas: `sac_mensagens` (a conversa) + `sac_trocas` (cada mensagem). A tabela antiga de testes é recriada sozinha.
- A tela do administrador se atualiza a cada 20 s e mostra uma faixa vermelha quando há conversa aguardando.
- Teste: `node testes/sac.mjs` (47 verificações).

## 2026-11-26 — Link do celular religado
- Link fixo: https://autoapp-bruno.serveousercontent.com (Serveo, porta 3000, modo dev). `app/next.config.ts` passou a liberar `*.serveousercontent.com` e `*.serveo.net` (antes só a Cloudflare), para os botões funcionarem pelo link.
- Ligar de novo após reiniciar o PC: `painel.ps1 -Acao ligar-auto` e o túnel `powershell -File "..\MVP automotivo\scripts\tunel-mvp.ps1" -Subdominio autoapp-bruno -Porta 3000`.
