# Para retomar: base de veículos, defeitos crônicos e FIPE

Conversa de 19/11/2026 (manhã), com o Claude no navegador. Este arquivo diz onde paramos e o que falta, para continuar depois sem perder nada.

## 1. O que já está pronto

- **Planilha** `C:\Projetos_BHG\Manutencao_preventiva_Top100_Blumenau.xlsx`, com as abas:
  - Base completa (app): 159 linhas de modelo + motor, dos 100 carros mais populares de Blumenau;
  - Padrões preventivos gerais: 14 itens de Bosch, Monroe, Cofap, Michelin e outros;
  - Defeitos crônicos: 94 defeitos de 50 modelos;
  - Manutenção 1 a 10 até 91 a 100;
  - Legenda;
  - Fontes.
- **Plano da busca por IA** para carros fora da base: `C:\Projetos_BHG\atualizacao-base-manutencao-ia.md`. Ainda é só plano; o cliente só vê o plano específico depois de o Admin aprovar.
- **Pacote de importação:** `importacao/base-referencia/` e o guia `atualizacao-base-referencia-veiculos.md`.
  - **Já instalado no app pelo VS Code:** seção 16 do `historico.md`, ponto de retorno na tag `antes-base-referencia`, testes em `testes/09-base-referencia.js`.

## 2. Decisões tomadas

- Cada valor da base traz a origem: manual da montadora, fonte técnica, referência de mercado, prática de oficina, a confirmar ou busca por IA.
- Sem dado da montadora, o alerta de óleo usa a prática de oficina: 10.000 km ou 6 meses. O app diz que é prática, não exigência da montadora.
- São sugestões preventivas, nunca obrigação nem condição de garantia:
  - fluido de freio a cada 20.000 km ou 1 ano;
  - amortecedor aos 40.000 km;
  - filtros extras junto com o óleo.
- Defeito crônico é do **modelo**, não do carro. No anúncio aparece a frase "Relatos sobre o modelo, não sobre este carro."
- Os itens do site au7o (compilado com IA) ficam **fora do anúncio de venda** até o Admin conferir (`MOSTRAR_COMPILACAO_NO_ANUNCIO = false` em `lib/referencia.ts`).
- Correção vinda de OS só muda a base depois da aprovação do Admin, e não se perde quando a planilha for recarregada.

## 3. Onde paramos: FIPE atualizada

Pergunta: como ter a FIPE atualizada dos veículos? Resposta dada:
- A própria FIPE não tem API pública. Vende a tabela completa para uso comercial.
- **Serviços que repassam os dados:**

| Serviço | Custo | Vale para |
|---|---|---|
| fipe.api.br | Grátis com limite diário | Protótipo e começo |
| Parallelum (fipe.online) | Grátis com limite; token para mais uso | Protótipo |
| BrasilAPI | Grátis, sem cadastro | Reserva, se a principal sair do ar |
| Consulta de Placa (consultadeplaca.net) | Paga por consulta | Cadastro pela placa |

- **Como montar no app:**
  - guardar o preço uma vez por mês por veículo e só consultar de novo quando o mês de referência mudar;
  - gravar o código FIPE de cada carro: o cliente escolhe a versão uma vez, ou o app puxa pela placa;
  - ter uma fonte de reserva e, em último caso, usar o último valor guardado.
- **Onde usar:**
  - faixa "seu carro vale entre X e Y" no Vender;
  - acima ou abaixo da FIPE no anúncio;
  - valor acima da tabela no selo Certificado;
  - FIPE menos o custo dos reparos no repasse;
  - frota e proteção veicular.
- **Ressalvas:**
  - para lançar, contratar um serviço com contrato ou falar com a FIPE (ponto para o advogado);
  - FIPE é preço médio, então mostrar sempre o mês de referência;
  - as APIs não foram testadas na conversa (sem internet no terminal).

**Próximo passo combinado:** preparar o `atualizacao-fipe.md` no mesmo formato do guia da base de veículos (tabela, código e uso em cada aba), para instalar pelo VS Code.

## 4. O que falta

1. **FIPE:** fazer o `atualizacao-fipe.md` e escolher o serviço (sugestão: fipe.api.br para o protótipo).
2. **Defeitos crônicos dos 50 modelos ainda sem pesquisa**, de 10 em 10. Depois de pesquisar, rodar `importacao/base-referencia/ferramentas/exportar_planilha.py` e trocar `VERSAO_DADOS_REFERENCIA`. Os 50 modelos, pela posição no ranking:
   - 22 Argo, 24 Kicks, 30 Celta, 35 207, 36 Kwid, 37 Clio, 38 up!, 39 Duster, 40 Nivus;
   - 42 Cruze, 43 Hilux, 45 Etios, 50 Ranger, 51 Yaris, 52 Sportage, 53 Classic, 55 Tucson, 57 Jetta, 59 Versa, 60 206;
   - 61 S10, 62 Pajero, 63 C4, 65 Dolphin, 66 2008, 67 Fastback, 68 307, 69 Corolla Cross, 70 Pulse, 71 Amarok, 73 Agile, 74 March, 77 Frontier, 78 Ducato, 79 Sprinter, 80 Song;
   - 82 Golf, 83 Tiguan, 86 Tiggo 7, 88 Picanto, 89 WR-V, 90 Haval H6, 91 Cerato, 92 Sentra, 93 Captur, 95 Vectra, 96 X1, 97 L200, 98 Kombi, 99 320i.
3. **Lacunas da base de manutenção:**
   - 86 das 159 linhas sem a quantidade de óleo;
   - 17 sem intervalo de revisão (picapes, vans, BYD, Haval e BMW).
4. **No app (pendências da seção 16 do `historico.md`):**
   - comprovante de reparo ao anunciar;
   - lista de defeitos do modelo dentro do repasse;
   - busca automática por IA;
   - o Admin conferir os 17 itens de compilação pendentes.

## 5. Como retomar

Abrir uma conversa e dizer, por exemplo: "leia `C:\Projetos_BHG\Projeto_App_Automotivo\RETOMAR_base_veiculos_2026-11-19.md` e vamos continuar pela FIPE", ou "...pelos defeitos dos 50 modelos que faltam".
