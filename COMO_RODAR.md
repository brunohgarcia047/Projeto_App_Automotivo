# Como rodar o app no seu computador

Guia para quem não é da área de desenvolvimento. Siga na ordem.

## O que já está instalado

- **Node.js** (motor que executa o app). Instalado em 10/11/2026.
- **Git** e **GitHub CLI** (controle de versão).
- As bibliotecas do app ficam na pasta `app/node_modules` (criadas pelo comando `npm install`).

## Jeito mais fácil: duplo clique

1. Abra a pasta `Projeto_App_Automotivo`.
2. Dê **duplo clique em `iniciar.bat`**.
3. Uma janela preta vai abrir e, em alguns segundos, o navegador abre em `http://localhost:3000`.
4. Para **parar** o app, feche a janela preta (ou aperte `Ctrl + C` nela).

Enquanto a janela preta estiver aberta, o app está no ar. Só funciona no seu computador (ninguém de fora acessa).

## Pelo terminal (alternativa)

Abra o PowerShell na pasta do projeto e rode:

```
cd app
npm run dev
```

Depois abra `http://localhost:3000` no navegador.

## Como testar

Na tela inicial você escolhe com qual perfil entrar. Não há senha nesta versão.

| Perfil | O que dá para fazer |
|---|---|
| **Cliente** (Ana, Carlos Premium, Garagem Ilha Motors) | Home com busca por texto, emergência, favoritos, promoções, postos, conta e Premium, venda e compra de carros, além do fluxo de OS (vistoria, retificação, aprovar saída, garantia). |
| **Prestador** (21 de exemplo) | Kanban, funcionários, estoque, compras, financeiro, histórico, avaliações, divulgação, e abas próprias de posto, vistoria e lataria. |
| **Admin** | Painel geral, aprovações, disputas, regras e taxas, aparência (cores e logo), ranking e métricas. |

### Roteiro sugerido de teste (20 minutos)

1. Entre como **Ana Souza**. Em **Buscar serviços**, escolha **Oficina mecânica**, o serviço **Troca de óleo e filtro** e troque a **linha da peça** (original, primeira linha, econômica). Veja o preço de cada oficina mudar.
2. Abra a **Oficina do Zé** e solicite o serviço. Na OS, troque a linha de uma peça só e depois de todas.
3. Saia, entre como prestador **Oficina do Zé**. Clique em **Aceitar orçamento e agendar**.
4. Volte como Ana: a OS está **Aguardando entrada do veículo** e **nenhum pagamento foi feito**. Faça a **vistoria de chegada**.
5. Como Oficina do Zé: faça a **vistoria de entrada** (desmarque um item para ver a divergência), depois **Carro entrou**. O pagamento fica retido e as peças ficam marcadas como encomendadas.
6. Ainda como oficina, envie uma **retificação** com justificativa e prova. Como Ana, **aprove a diferença** (ou recuse para ver o estorno).
7. Como oficina, **conclua**. Como Ana, **avalie**.
8. **Lataria**: como Ana, em **Lataria (leilão)**, abra uma chamada. Entre como **Lataria Mestre** e **Pintura & Cia** e envie propostas. Volte como Ana e escolha uma.
9. **Insulfilm**: abra o **Som & Film Center** e use o calculador. Escolha a película 20% para ver o aviso legal.
10. **Outros**: como **Som & Film Center**, proponha uma categoria regulada sem licença. Como **Admin**, em **Revisão de categorias**, tente aprovar (bloqueia) e peça mais dados. Complete como prestador e aprove como admin. Como Ana, veja em **Outros**.

### Módulo de Frotas (locadora, Polícia Militar e empresa com frota)

Na tela inicial há cartões novos: **Frotista**, **Policial**, **Proprietário de veículo**. Contas de exemplo:

| Quem | Como entrar | O que ver |
|---|---|---|
| Luciana (admin da Car Locações) | Frotista > Car Locações · Luciana Prado | Painel, veículos, locação (clientes, contratos, pagamentos, limite de km, manutenção, devolução, entrada de veículo, proprietários, configurações), financeiro, usuários |
| Beto (mecânico da Car Locações) | Frotista > Beto Mecânico | Só a fila de trabalho, a minha oficina e os veículos; sem financeiro |
| Cap. Almeida (comando da PM) | Frotista > 1º BPM · Cap. Almeida | Painel do comando, quadro, policiais, busca por placa; só consulta |
| Sd. Paulo (mecânico do batalhão) | Frotista > 1º BPM · Sd. Paulo | Quadro das viaturas, fila, vistorias diárias, manutenções futuras |
| Sd. Marcos, Cb. Ana, Sgt. Ricardo (policiais) | Policial, senha **pm1234** | Retirar viatura (QR: VTR-0007 a VTR-0014), relatar, PANE, entregar |
| Cb. Rodrigo (policial sem acesso) | Convite PM-CONV-004 em /ativar | Cria a senha e entra |
| Rafael Dias (motorista alugado) | Cliente > Rafael Dias > Alugar | Pagamento semanal, km, vistoria mensal, problema, devolução |
| Marina Costa (cliente novo) | Cliente > Marina Costa > Alugar | Pedido de aluguel pendente de aprovação |
| João Pereira (proprietário) | Proprietário | Carros e extrato semanal |

O administrador do app liga e desliga módulos de cada frotista em **Admin > Frotistas**.

Roteiro rápido da locadora: (1) como Luciana aprove o pedido da Marina em *Clientes e liberações*; (2) crie o contrato dela em *Contratos* e anexe um PDF (nome terminando em .pdf); (3) como Marina digite a placa PLK2B22; (4) em *Pagamentos* confira um comprovante; (5) registre uma devolução com lavação e veja a tarefa na fila do Beto; (6) em *Entrada de veículo* cadastre um carro com um documento divergente e veja o bloqueio.

Roteiro da PM: (1) entre como Cb. Ana e retire a viatura VTR-0011; (2) relate um problema e aperte PANE; (3) entre como Sd. Paulo e veja o PANE em vermelho no quadro; (4) envie um defeito para a licitação e abra o diagnóstico; (5) como Cap. Almeida veja o tempo parado e a previsão anual.

### Voltar ao estado inicial

Os dados ficam no arquivo `app/data/app.db`. Para zerar tudo e voltar aos dados de exemplo:

1. Pare o app (feche a janela preta).
2. Apague o arquivo `app/data/app.db` (e os arquivos `app.db-wal` e `app.db-shm`, se existirem).
3. Inicie o app de novo. Ele recria o banco com os dados de exemplo.

Quando a estrutura do banco muda em uma nova versão, o app faz isso sozinho na primeira vez que abre.

## Se der problema

- **"npm não é reconhecido"**: feche e abra o terminal de novo (o Node foi instalado hoje e o terminal antigo não enxerga).
- **Porta 3000 ocupada**: já existe um app rodando. Feche a outra janela preta e tente de novo.
- **Tela em branco ou erro vermelho**: copie a mensagem da janela preta e cole na conversa com o Claude.
