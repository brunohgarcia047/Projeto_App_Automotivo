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
| **Cliente** (Ana Souza ou Carlos Lima, ou crie o seu) | Cadastrar veículo, registrar km, fazer vistoria inicial, ver alertas de manutenção, buscar prestadores (filtrar por categoria e ordenar), solicitar serviço, aprovar ou recusar orçamento, avaliar. |
| **Prestador** (10 prestadores de exemplo) | Ver pedidos novos, confirmar ou recusar com motivo, fazer vistoria de entrada, montar orçamento (peças + mão de obra), enviar ao cliente, iniciar e concluir serviço, ver agenda. |
| **Admin** | Ver métricas gerais, todas as OS, receita do app e o ranking com a pontuação de cada prestador. |

### Roteiro sugerido de teste (15 minutos)

1. Entre como **Ana Souza**. Veja os alertas de manutenção do Gol.
2. Clique em **Buscar um serviço**, escolha a categoria **Oficina mecânica**, teste as ordenações.
3. Abra a **Oficina do Zé** e solicite uma **Troca de óleo** (preventiva) para uma data futura.
4. Clique em **Sair**, entre como prestador **Oficina do Zé**. O pedido aparece em *Novos pedidos*. Confirme.
5. Saia, entre como Ana de novo. A OS está com **Orçamento enviado**. Aprove.
6. Volte como Oficina do Zé: **Iniciar serviço**, depois **Concluir**.
7. Volte como Ana e **avalie** o serviço.
8. Repita com atendimento **corretivo** no AutoCenter Trindade para ver o prestador montando o orçamento peça por peça, com os grupos *defeito / recomendado / opcional*.
9. Entre como **Admin** e veja o ranking e a receita do app.

### Voltar ao estado inicial

Os dados ficam no arquivo `app/data/app.db`. Para zerar tudo e voltar aos dados de exemplo:

1. Pare o app (feche a janela preta).
2. Apague o arquivo `app/data/app.db` (e os arquivos `app.db-wal` e `app.db-shm`, se existirem).
3. Inicie o app de novo. Ele recria o banco com os dados de exemplo.

## Se der problema

- **"npm não é reconhecido"**: feche e abra o terminal de novo (o Node foi instalado hoje e o terminal antigo não enxerga).
- **Porta 3000 ocupada**: já existe um app rodando. Feche a outra janela preta e tente de novo.
- **Tela em branco ou erro vermelho**: copie a mensagem da janela preta e cole na conversa com o Claude.
