# Atualização: base de referência de veículos (manutenção, padrões e defeitos crônicos)

Data: 19/11/2026. Origem dos dados: `C:\Projetos_BHG\Manutencao_preventiva_Top100_Blumenau.xlsx`.

## 1. O que entra no app

Uma base única, consultada por todas as abas:

| Conteúdo | Quantidade | Arquivo |
|---|---|---|
| Ficha de manutenção por modelo + motor (óleo, litros, revisão, filtros, correia, fluidos, freios, amortecedores, pneus, palheta, práticas de oficina e ressalvas) | 159 linhas, 100 modelos | `referencia/modelos.json` |
| Padrões preventivos gerais dos fabricantes de peças (Bosch, Monroe, Cofap, Michelin etc.) | 14 itens | `referencia/padroes.json` |
| Defeitos crônicos relatados por donos e mecânicos | 94 defeitos, 50 modelos | `referencia/defeitos.json` |
| Fontes consultadas | 103 | `referencia/fontes.json` |

Cada valor traz a origem ao lado (`confianca`): `manual` (manual da montadora), `tecnica` (fonte técnica que cita o manual), `mercado` (referência de mercado), `oficina` (prática de oficina), `confirmar` (a confirmar), `ia` (busca automática, ainda não aprovada). **Nenhum valor aparece na tela sem a origem.**

Lacunas conhecidas: 86 das 159 linhas não têm a quantidade de óleo, e 17 não têm o intervalo de revisão (picapes, vans, BYD, Haval e BMW). Nesses casos o app usa a prática de oficina, sempre dizendo que é prática e não regra da montadora (ver item 4).

## 2. Arquivos do pacote

Pasta `importacao/base-referencia/` no projeto:

```
codigo/
  schema-referencia.ts   tabelas ref_* e a coluna veiculos.ref_modelo_id
  seed-referencia.ts     carga dos JSON (só recarrega quando VERSAO_DADOS_REFERENCIA muda)
  referencia.ts          consultas usadas pelas telas
  referencia/*.json      os dados
ferramentas/
  exportar_planilha.py   gera os JSON de novo a partir da planilha
```

O código já foi testado fora do app com o SQLite do Node (`node:sqlite`): carga, recarga, busca do modelo, ficha por perfil, defeitos e o fluxo de correção aprovada.

## 3. Instalação (fazer no VS Code, nesta ordem)

1. Copiar `codigo/schema-referencia.ts`, `codigo/seed-referencia.ts`, `codigo/referencia.ts` e a pasta `codigo/referencia/` para `app/src/lib/`.
2. `app/src/lib/schema.ts`:
   - importar `TABELAS_REFERENCIA` e `COLUNAS_REFERENCIA` de `./schema-referencia`;
   - em `criarTabelas`, logo depois de `db.exec(TABELAS_FROTA);`, adicionar:
     ```ts
     db.exec(TABELAS_REFERENCIA);
     for (const sql of COLUNAS_REFERENCIA) { try { db.exec(sql); } catch { /* coluna já existe */ } }
     ```
   - **não** precisa subir `VERSAO_SCHEMA`: as tabelas são novas e a coluna é aditiva, então os dados de teste continuam.
3. `app/src/lib/db.ts`: importar `semearReferencia` de `./seed-referencia` e chamar `semearReferencia(conexao);` logo depois de `semearDados(conexao);`.
4. `app/src/lib/tipos.ts`: em `interface Veiculo`, adicionar `ref_modelo_id: string | null;`.
5. Rodar `npm run dev` e abrir qualquer tela; no primeiro acesso a base é carregada (159 modelos).
6. Seguir o item 5, aba por aba.

## 4. Regras (copiar para o REGRAS.md)

- A base é referência, não ordem. A decisão técnica é da oficina, e o app não faz venda casada (mantém a regra dos alertas).
- Intervalo de óleo para os alertas (`intervaloOleo`): usa o da montadora quando existe. Sem ele, usa a prática de oficina (10.000 km ou 6 meses) e mostra "prática de oficina". Para o cliente, a prática aparece como recomendação preventiva, sem dizer que é exigência.
- Fluido de freio a cada 20.000 km ou 1 ano, amortecedor aos 40.000 km e filtros extras junto com o óleo são **sugestões preventivas**. Nunca mostrar como obrigação, e nunca como condição de garantia.
- Valor com confiança `confirmar` aparece com o aviso "a confirmar no manual ou na etiqueta do carro".
- Defeito crônico é do **modelo**, não do carro. Todo texto que mostra defeitos diz isso.
- No anúncio de venda só aparecem defeitos com origem identificada: relatos de donos, mecânicos, montadora e OS aprovadas. Os itens da compilação au7o (feita com IA) ficam de fora até o Admin conferir, pela constante `MOSTRAR_COMPILACAO_NO_ANUNCIO` em `referencia.ts`. Hoje isso deixa Voyage, Logan e 208, entre outros, sem pontos de atenção no anúncio; conferir esses itens é a primeira tarefa do Admin.
- Correção vinda de OS (mecânico ou cliente) só muda a base depois da aprovação do Admin. O valor aprovado fica marcado como `ajuste_os` e **não é apagado** quando a planilha for recarregada.
- Defeito novo registrado em OS entra "em análise" e só aparece aos outros depois da aprovação.

## 5. Onde usar em cada aba

### Cliente
- **Cadastrar veículo** (`cliente/veiculos/novo`): depois de marca, modelo e ano, chamar `encontrarModelos(marca, modelo, ano)`.
  - Uma opção: vincular sozinho com `vincularVeiculo`.
  - Várias (motores diferentes): mostrar a lista de motores para o cliente escolher.
  - Nenhuma: salvar normalmente e marcar o plano como "em análise". É aqui que entra a busca da IA, quando existir; o plano está em `C:\Projetos_BHG\atualizacao-base-manutencao-ia.md`.
- **Meu veículo** (`cliente/veiculos/[id]`):
  - novo bloco "Ficha de manutenção" com `fichaTecnica(id, "cliente")`, cada linha com o rótulo da origem;
  - bloco "Pontos de atenção do modelo" com `defeitosDoModelo(marca, modelo)`, mostrando sintoma e o que verificar, e um botão para pedir orçamento na oficina para aquele item.
- **Alertas** (`alertasDoVeiculo` em `repo.ts`): para o serviço de troca de óleo, trocar o `intervalo_km` fixo do serviço por `intervaloOleo(veiculo.ref_modelo_id)`. Passar a considerar também o tempo (meses desde a última troca), não só a km.
- **Buscar serviço**: em pneus, a medida sugerida vem do campo `pneus` da ficha. Em troca de óleo, a quantidade de litros vem de `oleo_litros`, para o orçamento já sair com a quantidade certa de peça.

### Prestador
- **OS** (`prestador/os/[id]`):
  - painel lateral "Ficha do veículo" com `fichaTecnica(id, "prestador")` completa, incluindo práticas de oficina, ressalvas e links das fontes;
  - lista "Defeitos conhecidos deste modelo" com `defeitosDoModelo` para o diagnóstico.
- **Botão "Sugerir correção"** em cada linha da ficha: chama `sugerirAjuste`, com prova obrigatória (foto do manual, da etiqueta ou da peça), e segue o mesmo padrão de prova da retificação.
- **Botão "Registrar defeito"**: chama `registrarDefeitoDaOS`.
- **Histórico**: ao fechar uma OS de óleo, a próxima troca é calculada pela ficha, o que alimenta `clientesProximaRevisao`.

### Frota (locadoras e PM)
- `frota/preventiva` e `frota/veiculos/[id]` usam a mesma ficha e o mesmo `intervaloOleo`.
- O alerta de óleo da locadora (`alertaOleo`) passa a usar o intervalo do modelo, quando existir, no lugar do intervalo fixo.

### Compra e venda
- **Anúncio** (`cliente/anuncios/[id]`): dois blocos novos, abaixo das fotos.
  - **Ficha técnica:** `fichaTecnica(id, "anuncio")` mostra motor, comando (correia ou corrente), óleo, revisão, correia e pneus, para o comprador saber o que vem de manutenção.
  - **Pontos de atenção do modelo:** `defeitosDoModelo(marca, modelo, { perfil: "anuncio" })`. Mostra uma frase fixa: "Relatos sobre o modelo, não sobre este carro." Cada item leva a "Pedir avaliação na oficina de confiança", e a avaliação já vai com a lista desses itens para o mecânico conferir.
  - **Selo Certificado:** se o histórico do carro no app mostrar o item resolvido (por exemplo, OS de troca da correia), o ponto aparece como "resolvido em OS de dd/mm/aaaa". Isso valoriza o carro.
- **Vender** (`cliente/vender`):
  - antes de publicar, o vendedor vê os mesmos pontos de atenção e pode anexar comprovante de que já resolveu (nota ou OS). O app sugere o serviço quando não resolveu, o que ajuda a ganhar com a indicação de serviços;
  - na "Oportunidade de repasse", a lista de defeitos que o vendedor marca pode vir dos defeitos do modelo, além da lista genérica, com o custo estimado nos parceiros.

### Admin
- **Aprovações**: nova aba "Base de veículos" com três listas.
  1. Sugestões de correção vindas de OS (`sugestoesPendentes`), mostrando valor atual, valor sugerido, prova e quantos autores diferentes sugeriram o mesmo (`sugestoesIguais`). Botões "Aprovar" e "Recusar" (`decidirSugestao`).
  2. Defeitos registrados em OS, em análise.
  3. Itens da compilação au7o a conferir: ao confirmar com outra fonte, trocar a origem para `donos` ou `mecanicos`, e o item passa a aparecer no anúncio.

## 6. Testes depois de instalar

1. Ana Souza: cadastrar um Gol 2012. Ele deve vincular sozinho ao motor EA111 e mostrar a ficha e os 4 pontos de atenção.
2. Cadastrar um Onix 2022. Deve vincular à 2ª geração e mostrar a correia banhada a óleo como gravidade alta.
3. Cadastrar um carro fora da base (por exemplo, Tesla Model 3). Deve salvar sem erro e mostrar o plano "em análise", com os padrões gerais.
4. Como Oficina do Zé, numa OS do Gol: sugerir correção dos litros de óleo com foto. Como Admin, aprovar. A ficha deve mostrar o valor novo com origem "ajuste de OS".
5. Anunciar o Gol e abrir o anúncio como outro cliente. Deve aparecer a ficha e só os pontos de atenção com origem identificada, com a frase "relatos sobre o modelo".
6. Reiniciar o app. Os dados de teste e o ajuste aprovado continuam.

## 7. Atualizar os dados no futuro

1. Editar a planilha `Manutencao_preventiva_Top100_Blumenau.xlsx`.
2. Rodar `python ferramentas/exportar_planilha.py <planilha> app/src/lib/referencia`. Precisa de Python com `openpyxl`.
3. Em `seed-referencia.ts`, trocar `VERSAO_DADOS_REFERENCIA` para a data do dia.
4. Reiniciar o app. A base da planilha é atualizada, e o que veio de OS aprovada e da IA fica.

## 8. Fora desta atualização

- A busca automática por IA para modelos fora da base, já planejada em `atualizacao-base-manutencao-ia.md`.
- Os defeitos crônicos dos 50 modelos ainda não pesquisados. Quando a planilha ganhar essas linhas, basta o passo do item 7.
- A revisão jurídica do texto dos pontos de atenção no anúncio, já listada como pré-requisito no plano da IA.
