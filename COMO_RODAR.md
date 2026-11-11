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
| **Cliente** (Ana Souza ou Carlos Lima, ou crie o seu) | Cadastrar veículo (com porte e conferência do documento), registrar km, vistoria inicial, alertas de manutenção, buscar prestadores comparando o preço do mesmo serviço na mesma linha de peça, solicitar serviço, trocar a linha da peça dentro da OS, fazer a vistoria de chegada, aprovar ou recusar orçamento e retificação, cancelar sem custo antes da entrada, abrir leilão reverso de lataria, calcular insulfilm, pedir serviços da aba Outros, avaliar. |
| **Prestador** (15 prestadores de exemplo) | Ver pedidos, aceitar orçamento ou recusar com motivo, vistoria de entrada, registrar a entrada do carro (retém pagamento e encomenda peças), montar orçamento corretivo, retificar a OS com prova, concluir e liberar pagamento, responder chamadas de leilão (latoarias), ver parceiros, propor categorias novas na aba Outros. |
| **Admin** | Métricas, todas as OS com situação do pagamento, ranking (com penalidade por atraso) e fila de revisão das categorias propostas. |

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
