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

## Compartilhar com alguém de fora (link temporário)

1. Dê **duplo clique em `compartilhar.bat`**. Ele liga o app (se ainda não estiver ligado), abre o túnel pela Cloudflare e só mostra o link quando ele realmente abre. Se a Cloudflare pedir para esperar (limite de links criados em pouco tempo), ele tenta de novo sozinho.
2. A janela mostra um link do tipo `https://alguma-coisa.trycloudflare.com` e já o copia. Mande esse link para o colega.
3. Vale só enquanto a janela estiver aberta e muda a cada vez que você roda o arquivo.
4. Para desligar o link, aperte Enter na janela (ou feche-a). O app continua rodando no seu computador. A lógica está em `compartilhar.ps1`; o `.bat` só chama ele.

Quem abrir o link vê o app igual a você, inclusive os atalhos de teste sem senha. Não compartilhe o link publicamente. O programa do túnel (`cloudflared`) foi instalado em 16/11/2026 com `winget install --id Cloudflare.cloudflared`; não precisa de conta.

## Pelo terminal (alternativa)

Abra o PowerShell na pasta do projeto e rode:

```
cd app
npm run dev
```

Depois abra `http://localhost:3000` no navegador.

## Como testar

Na tela inicial há quatro cartões: **Cliente**, **Prestador de serviço**, **Frotista** e **Administrador**. Clique em "Entrar como..." para abrir os campos de login. O administrador entra direto, sem senha (provisório, só para testes). Os dados de teste abaixo ficam só neste guia e no arquivo de dados iniciais do projeto, não aparecem na tela.

| Cartão | Como entrar | Contas de teste |
|---|---|---|
| **Cliente** | CPF + senha | Todos com a senha **cliente123**. Ana Souza 123.456.789-00, Carlos Lima (Premium) 987.654.321-00, Garagem Ilha Motors 12.345.678/0001-90, Rafael Dias (motorista alugado) 444.555.666-77, Marina Costa (pedido de aluguel) 555.666.777-88 |
| **Prestador de serviço** | CNPJ + Admin ou Funcionário + nome + senha | AutoCenter Trindade, CNPJ 11.111.111/0001-11. Admin: Roberta / **prestador123**. Funcionário: Marcelo / **func1234**. Os outros prestadores do roteiro entram com CNPJ NN.000.000/0001-00 (NN = número do prestador: Oficina do Zé 01, Som & Film Center 10, Lataria Mestre 12, Pintura & Cia 13), Admin, nome **Admin**, senha **prestador123** |
| **Frotista** | CNPJ + Admin ou Funcionário + nome + senha | Todos com a senha **frota123**. Car Locações, CNPJ 12.345.000/0001-10 (Admin: Luciana Prado; Funcionário: Beto Mecânico). 1º BPM Blumenau, CNPJ 00.394.000/0001-00 (Admin: Cap. Almeida; Funcionário: Sd. Paulo). Rota Sul, CNPJ 55.222.111/0001-77 (Admin: Marta Souza; Funcionário: Joel Mecânico) |
| **Policial** (entra pelo cartão Cliente) | CPF + senha | Sd. Marcos Teixeira: 101.101.101-01 / **pm1234**. Vê a aba "Viaturas (PM)" |
| **Proprietário de carro da locadora** (entra pelo cartão Cliente) | CPF + senha | João Pereira: 111.222.333-44 / **cliente123**. Vê só a aba "Meus carros e faturamento" (no lugar de "Alugar") |

O CNPJ digitado nos cartões Prestador e Frotista fica salvo no navegador para os próximos logins. Quem é novo usa o link "Sou novo, quero me cadastrar" de cada cartão. Convite de policial de exemplo: código PM-CONV-004 em /ativar (CPF 104.104.104-04), depois entra pelo cartão Cliente.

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

Contas de teste do Módulo de Frotas estão na tabela acima. Roteiros logo abaixo. O administrador do app liga e desliga módulos de cada frotista em **Admin > Frotistas**.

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

### Atalhos de teste (sem senha)

Só no modo de desenvolvimento (este computador). Escreva a palavra no campo e clique em entrar; a senha e o nome podem ficar em branco.

| Cartão | Escreva no campo | Entra como |
|---|---|---|
| Cliente (campo CPF) | `cliente` | Ana Souza |
| | `premium` | Carlos Lima (Premium) |
| | `garagem` | Garagem Ilha Motors |
| | `locador` | Rafael Dias (alugou um carro) |
| | `locatario` | João Pereira (dono dos carros, vê faturamento) |
| | `policial` | Sd. Marcos Teixeira (vê "Viaturas (PM)") |
| | `novo` | Marina Costa (pedido de aluguel pendente) |
| Prestador (campo CNPJ) | `prestador` | AutoCenter Trindade: Admin = Roberta, Funcionário = Marcelo |
| | `oficina` | Oficina do Zé: Admin, Funcionário = Marcos |
| Frotista (campo CNPJ) | `locadora` | Car Locações: Admin = Luciana, Funcionário = Beto |
| | `pm` | 1º BPM: Admin = Cap. Almeida (comando), Funcionário = Sd. Paulo |
| | `empresa` | Rota Sul: Admin = Marta, Funcionário = Joel |

Nos cartões Prestador e Frotista, marque **Admin** ou **Funcionário** antes de entrar. Esses atalhos ficam em `app/src/lib/acesso.ts` e devem ser apagados antes de usar o app com gente de verdade.

## Balão SAC

O balão **SAC** (canto da tela) leva a mensagem para Administração › **Mensagens (SAC)**. Para oferecer também o botão do WhatsApp no balão, crie o arquivo `app/.env.local` com a linha `SAC_WHATSAPP=5547999999999` (código do país + DDD + número) e reinicie o app. Teste automático: `node testes/sac.mjs`.
