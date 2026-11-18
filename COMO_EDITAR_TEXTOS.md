# Como usar o app e mudar os textos sem o Claude

## Ligar o app
Duplo clique em **iniciar.bat** (pasta `Projeto_App_Automotivo`). O navegador abre em http://localhost:3000. Deixe a janela preta aberta; fechar desliga o app.
Para ver todos os perfis de teste: http://localhost:3000/perfis-teste (entra com um clique).
Para mostrar a alguém de fora: **compartilhar.bat**.

## Mudar um texto do site
1. Duplo clique em **trocar-texto.bat**.
2. Cole o texto que aparece hoje na tela (exatamente igual) e aperte Enter.
3. Ele mostra em quais arquivos o texto está. Digite o texto novo, confirme com `s`.
4. Atualize o navegador (F5). Antes de trocar, o programa guarda uma cópia em `backups\textos-...`; para desfazer, copie os arquivos dessa pasta de volta ao mesmo caminho.

Observações:
- Só troca textos fixos das telas (títulos, botões, avisos). Nome do app, frase de abertura e cores estão no menu do administrador: **Aparência**.
- Se o texto não for achado, ele muda com os dados (nome, valor, data) ou está quebrado em várias linhas; tente um pedaço menor.
- Troque textos curtos com cuidado: um texto como "Salvar" muda TODOS os botões "Salvar". O programa mostra quantos lugares serão alterados antes de você confirmar.
- Lista dos textos por tela: `levantamento-textos-das-telas.md`.

## Guardar no GitHub (privado)
Depois de mudar, no PowerShell, dentro da pasta do projeto:
```
git add -A
git commit -m "Troca de textos"
git push
```
