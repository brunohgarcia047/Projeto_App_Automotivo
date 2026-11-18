# Relatório do teste completo do AutoApp (2026-11-18)

Um robô (`testes/*.js`) usou o app como usuário de verdade (telas e botões, não atalhos no banco): 16 prestadores, 12 clientes com 20+ carros, ordens de serviço, cancelamentos, compra e venda, frotas, locadora e Polícia Militar.
**Resultado: cerca de 640 verificações, ~96% OK.** Tudo o que foi criado está salvo no app (senha de todos os logins de teste: `teste1234`; também há os atalhos de teste sem senha na tela de entrada).

## Fontes dos dados reais
Modelos e preços de referência de carros (ranking de vendas 2026 / tabela FIPE), peças de reposição com preços de mercado (catálogo da autopeça, 30 itens, fontes no cabeçalho de `testes/dados.js`), serviços e valores de oficinas. Pessoas e empresas são **fictícias de propósito** (CPF/CNPJ gerados válidos).

## O que foi testado e funcionou
- Cadastro e login de cliente, prestador (16 tipos), frota e admin; aprovação de prestadores e licenças.
- Pedido de serviço, orçamento (peças×1,30 + horas), aceite, vistoria de entrada, execução, desconto de estoque, aprovação de saída, pagamento retido/liberado, avaliação.
- Cancelamentos, leilão, promoção Premium, emergência (guincho), serviços regulados (licença), patrocínio (mínimo de 3 avaliações).
- Estoque do prestador, compras na autopeça parceira (pedir, receber, devolver), financeiro, funcionários.
- Compra e venda de carros: anúncios, chat/proposta, vistoria cautelar.
- Frotas: veículos, QR, vistorias, km, óleo, tarefas do mecânico, preventiva.
- Locadora: pedido de aluguel, contrato em PDF, placa, convite de balcão, Pix semanal (recusar/aprovar), km e limite, vistoria mensal, problema + carro reserva, devolução/lavação/contestação, encerramento, entrada de carro com 3 documentos (divergência bloqueia e desbloqueio é registrado), proprietários.
- Polícia Militar: planilha de policiais, convite, ativação, retirada por QR, relato, PANE, diagnóstico para licitação, comando, busca por placa/data/hora, desativar/reativar.
- Admin: regras/taxas, aparência, frotistas e módulos.

## Problemas REAIS encontrados no app (a corrigir)
| Gravidade | Onde | Problema |
|---|---|---|
| Alta | Funcionário do prestador (5.3, 5.5) | Funcionário sem permissão abre Financeiro, Compras e Gestão de funcionários **digitando o endereço**, e consegue cadastrar outro funcionário (a proteção só esconde o menu). |
| Alta | Chat de compra e venda (4.3) | Um terceiro consegue ler a conversa privada comprador/vendedor. |
| Média | Admin (5.10) | Taxa do app negativa é aceita. |
| Média | Veículos (1.4) / Anúncios (4.1) | Mesma placa cadastrada duas vezes; mesmo carro com 2 anúncios ativos. |
| Média | LGPD (5.9) | Ao excluir a conta, os veículos do cliente continuam no banco. |
| Média | Agenda (2.11) | Dá para agendar numa data que já passou; prestador não tem botão para registrar que o cliente **faltou**. |
| Média | Autopeça (1.9, 5.2) | Autopeça não consegue cadastrar o catálogo pela tela; o comparador não inclui a nova autopeça parceira. |
| Baixa | Cautelar (4.4) | Anúncio não sobe para "certificado" após o laudo. |
| Baixa | Busca (5.8) | "insulfilm" não leva ao serviço certo; prestador de Blumenau saiu com coordenadas de Florianópolis. |
| Baixa | Perfil do prestador (1.7) | Não há tela para definir valor da hora, descrição e especialidades. |

Falhas listadas como "7.x" em `resultados.json` foram erros do robô (formulário já usado em rodada anterior) e passaram nos retestes (`07b`, `07c`). Dado sujo deixado de propósito como evidência: placa RKA4B21 duplicada (veículos 7 e 25) e 2 anúncios do mesmo Corolla.

## Como supervisionar
Entre em http://localhost:3000, use os atalhos de teste ou os CPF/CNPJ de `testes/estado.json` com a senha `teste1234`. Para repetir tudo: `node testes/0X-*.js`.
