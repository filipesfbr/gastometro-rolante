# Plano — Empréstimos no Gastômetro

> Versão de 28/11/2026. Seção nova do site: quanto a Prefeitura de Rolante pegou emprestado, quanto já pagou
> de juros e de amortização, quanto ainda deve e o que isso representa para a cidade. Tudo com dado do
> Portal da Transparência e link para conferir. Plano geral do site: `docs/plano.md`. Regras: `docs/fonte-de-verdade.md`.

---

## Situação em 28/11/2026

- **Validação feita.** Os três empréstimos grandes (R$ 20 mi, R$ 8 mi e R$ 3 mi) estão no portal: são os
  **FINISA I, II e III da Caixa Econômica Federal**. O valor que entrou (receita de operação de crédito) bate ao
  centavo com o valor de cada contrato, e o saldo devedor de 31/12/2025 bate entre o Anexo 16 e o RGF Anexo 2.
- **Exceção na R8 autorizada pelo Filipe em 28/11/2026:** nome e descrição dos contratos de empréstimo podem
  ser gravados e publicados ("isso faz parte da transparência"). Ver a decisão DE1.
- Os scripts e dados da validação ficaram fora do repositório.

### Onde parou (30/11/2026) — ler antes de retomar

**Pronto e no PR `develop` → `main`** (commit autorizado pelo Filipe em 30/11/2026).

| Passo (seção 7) | Estado |
|---|---|
| 1. Testar tipo 6 | ✅ filtro do programa 905 funciona (seção 5.2) |
| 2. Config + regras | ✅ `config/emprestimos.json`; R2, R8 e hierarquia em `docs/fonte-de-verdade.md`; `AGENTS.md` e `README.md` |
| 3. Coletor | ✅ `coletor/src/emprestimos.ts` (classificação, receitas, resumo); `api.ts` (tipo 6 com programa 905, `listarReceitas`); `coletar.ts` (dívida por mês, carga histórica 2020–2023 uma vez só, receitas); `resumo.ts` (`emprestimos` no `site.json`); `tipos.ts` (`empenho`) |
| 4. Testes | ✅ `coletor/test/emprestimos.test.ts`; `npm test` 52 de 52, `tsc` e `eslint` limpos |
| 5. Coleta real | ✅ "Coleta ok: 35 meses conferem" (último empenho 27/11/2026). `data/emprestimos/2020.json`…`2026.json` e `receitas.json` gerados; recebido e juros de 2025 batem com a validação |
| 6. Site | ✅ `site/src/components/Emprestimos.tsx`, link no menu, `<Emprestimos />` no `App.tsx`, classes `.emp-*` no `app.css`. Visto pelo Filipe no navegador em 30/11/2026 |
| 7. Conferência final | ✅ varredura R8 (chaves permitidas e `grep`) limpa; `npm run lint`, `npm test` (52 de 52) e `npm run build` passam |

Ajustes de 30/11/2026, pedidos pelo Filipe depois de ver no navegador: "deve" virou "possui" no título; links
sem cor própria usavam o azul do navegador (`.pg a` ganhou `color:var(--ink)`); o topo do card ficou com o
título e uma linha curta, e os quatro números ganharam legenda (habitantes do IBGE e o ano anterior). Os juros
pagos ficam em âmbar, como o saldo.

Guarda R8 no `coleta.yml`: lista de chaves permitidas para `data/emprestimos/` (`c,d,e,l,n,p,t` e `c,d,t,v` nas receitas).

**Primeira coleta no GitHub:** a branch `data` ainda não tem `emprestimos/`, então a primeira coleta faz a carga
histórica de 2020–2023 (≈ 240 chamadas) e as receitas de 2020 a 2026 (≈ 83 chamadas): ≈ 11 min a mais, uma vez só.

**Badesul (conferido em 29/11/2026):** o amortizado de 2020 a 2025 (R$ 4.844.207,65) passa do dinheiro recebido
(R$ 4.232.341,22, todo em 2020–2021). Não é falha da coleta: não entrou empréstimo em 2018 nem em 2019. A
diferença deve ser correção do saldo prevista no contrato; os dois números são do portal.

**Para conferir de novo numa máquina nova:**

1. `ls data/emprestimos/`: tem de ter `2020.json` a `2026.json` e `receitas.json`. Se não tiver, a coleta não
   terminou ou não passou no R2: rodar `npm run coletar` (~25 min na primeira vez) e ler o erro do fim.
2. Conferir no `data/site.json` (`emprestimos.contratos`): `recebido` = 2000000000 (FINISA I), 800000000 (II),
   300000000 (III), 423234122 (Badesul); juros de 2025 em `emprestimos.anos["2025"].juros.p` = 543773561.
3. `npm run dev` e abrir `#emprestimos`: claro e escuro, 390 px sem rolagem horizontal, links dos PDFs e das leis.
4. Varredura R8: os dois `jq` e o `grep` do passo "Conferir que não há dados de credor" do `coleta.yml`, rodados
   localmente sobre `data/`.
5. `npm run lint && npm test && npm run build`.

**Ficou de fora desta versão:** CSV de `data/emprestimos/`; série histórica do saldo (RGF de 2022 em diante);
onde o dinheiro foi gasto (seção 1.6); comparação com outras cidades (seção 9).

**Manutenção à mão em `config/emprestimos.json`:** RGF Anexo II em janeiro (2º semestre) e julho (1º semestre);
Anexo 16 em março. Contrato novo: uma entrada em `contratos` antes do FINISA I (o `padrao` dele pega qualquer
"FINISA"). A coleta avisa "operação de crédito sem contrato no config" quando entrar dinheiro de um contrato novo.

---

## 1. O que o portal publica sobre os empréstimos (verificado em 28/11/2026)

### 1.1 Os contratos

| | FINISA I | FINISA II | FINISA III | Badesul (encerrado) |
|---|---|---|---|---|
| Banco | Caixa Econômica Federal | Caixa Econômica Federal | Caixa Econômica Federal | Badesul Desenvolvimento S.A. |
| Contrato | 0599.574-15 | 0611.584-00/2023 | 0634.256-14/2024 | — |
| Lei que autorizou | 4602/2021 (31/08/2021) | 4802/2022 (23/12/2022), alterada pela 4844/2023 | 5006/2024 (12/06/2024), "com a garantia da União" | 4108/2017 |
| Valor que entrou | **R$ 20.000.000,00** | **R$ 8.000.000,00** | **R$ 3.000.000,00** | R$ 4.232.341,22 |
| Quando entrou | 05/2022 a 03/2024 (5 liberações e 1 estornada) | 08/2023 a 09/2024 (3 liberações) | 11/2024 (1 liberação) | 03/2020 a 08/2021 |
| Prazo | 96 parcelas | 96 parcelas | 120 parcelas | — |
| Parcela em set/2026 | 26 de 96 | 7 de 96 | 1 de 120 | quitado em 2025 |
| Juros pagos (empenhos 2021–2026) | R$ 10,07 mi | R$ 2,85 mi | R$ 0,78 mi | R$ 1,41 mi |
| Amortizado (empenhos 2021–2026) | R$ 5,78 mi | R$ 0,71 mi | R$ 0,03 mi | R$ 4,69 mi |
| Saldo devedor em 31/12/2025 (Anexo 16) | R$ 16.261.515,01 | R$ 8.000.000,00 | R$ 3.000.000,00 | R$ 0,00 |
| Rendimento do dinheiro aplicado | R$ 0,48 mi | R$ 0,03 mi | — | — |

Também há leis de crédito com a Caixa de 2014 (3564/2014) e com a Caixa Estadual de 2010 (2719/2010). Não há
pagamento delas de 2021 para cá, e elas não aparecem no Anexo 16 de 2025.

### 1.2 Entrada do dinheiro (receitas)

`Usuario/Receitas/ListarReceitas` (**POST**, form-urlencoded: `token`, `Ano`, `Mes`, `entidade=0`, `draw`, `start`,
`length`). O código vem no campo `receita`, não em `codigo`.

- Empréstimo: códigos `2112…` ("Empréstimo FINISA", "Empréstimo FINISA II", "Empréstimo FINISA III",
  "Badesul - Infraestrutura"). O código mudou em 2023 (`2112001102…` → `2112010102…`).
- Há **estornos** (linha negativa: −2.915.256,58 em 12/2023 no FINISA I; −4.771,49 em 12/2024 no FINISA II).
  A soma por contrato com os estornos dá o valor exato do contrato.
- Rendimento da aplicação do dinheiro parado: códigos `1321…` ("Rendimentos - FINISA", "Rendimentos - FINISA II").
- Em 2025 e 2026 não entrou empréstimo novo (confirmado pelo RGF Anexo 4 do 1º semestre de 2026: tudo zero).

### 1.3 Pagamentos (despesas)

- **Juros:** elemento "Juros sobre a dívida por contrato". Em 2024 e 2025 esse elemento é **100% juro de
  empréstimo** (Caixa + Badesul, conferido ao centavo). Ou seja, o juro mês a mês já está nos dados que o
  Gastômetro coleta hoje (`data/despesas/*-elemento.json`).
- **Amortização:** elemento "Principal da dívida contratual resgatado". **Mistura** empréstimo com o
  parcelamento do INSS (Lei 4041/2017, 194 parcelas) e precatórios. Só o histórico do empenho separa.
- **Nome do contrato:** só no `descricaoLinha` do `Listar` **tipo 6** (por programa). O tipo 2 (elemento) vem sem
  histórico. Exemplos reais: "Valor referente juros empréstimo FINISA II - Contrato 0611.584-00/2023",
  "AMORTIZAÇÃO DA DIVIDA EMPRÉSTIMO FINISA I PARCELA 21/96", "AMORTIZAÇÃO DA DIVIDA EMPRESTIMOS FINISA III -
  PARCELA 01/120". O texto muda de formato ao longo dos anos (caixa, acento, "FINISA" sem número no começo).
- Todo empenho de dívida é do programa 905 "OPERAÇÕES ESPECIAIS SERVIÇO DA DIVIDA INTERNA", função 28
  "Encargos Especiais", e pago com "Outros Recursos não Vinculados" (dinheiro livre da prefeitura).
- `Usuario/Despesas/BuscaPorCodigo` (GET: `token`, `tipo`, `ano`, `entidade`, `empenho`) devolve o empenho com
  elemento, rubrica (`3290 21 01`), função, programa e vínculo preenchidos de uma vez, mas sem `descricaoLinha`.
- Mês a mês dos juros (todos os empréstimos, pago): 2025 entre R$ 378 mil e R$ 506 mil; 2026 até setembro
  R$ 3,75 mi. Em 2026 o empenho de abril está com R$ 0 pago e maio com R$ 814 mil (juro de abril empenhado de
  novo em maio). O mês é o do empenho, como no resto do site.

### 1.4 Documentos oficiais da dívida (Prestação de Contas)

`Usuario/PrestacaoContas/ListaPrestacaoContas` (GET: `token`, `descricao`, `dataInicial`, `dataFinal`, `tipo`,
`draw`, `start`, `length`): 339 documentos em PDF. Os que importam:

| Documento | Periodicidade | O que traz |
|---|---|---|
| Anexo 16 — Demonstrativo da Dívida Fundada Interna | anual (março) | **saldo devedor por contrato**, com a lei e a data de cada um |
| RGF Anexo II — Demonstrativo da DCL | semestral (jan e jul) | saldo de empréstimos, dívida consolidada (DC), DCL, RCL, % sobre a RCL e o limite do Senado |
| RGF Anexo IV — Operações de Crédito | semestral | empréstimos contratados no semestre e o limite de 16% da RCL |
| RREO Anexo III — Receita Corrente Líquida | bimestral | RCL |

RGF do 1º semestre de 2026: empréstimos R$ 25.457.849,41; DC R$ 28.790.379,61 (23,46% da RCL ajustada);
DCL R$ 12.012.922,38 (9,79%); RCL ajustada R$ 122.701.755,16; limite do Senado para a DC R$ 147,2 mi (120%).

Baixar o PDF (o link do portal abre um visualizador, `digitaldoc.abase.com.br`, que não serve para script):

1. `GET https://api-abs-doc.abase.com.br/revisions/file/public/generate/{link_publico_ged}` → devolve um nome de
   arquivo com hash (ex.: `7633260-39b2….pdf?isHistory=False`).
2. `GET https://api-abs-doc.abase.com.br/revisions/file/hash/{resposta}&download=true` → o PDF.

Os PDFs trazem nome e assinatura de servidores. O site só **linka** o documento, nunca copia o PDF.

### 1.5 Leis

`Usuario/Leis/Listar` (POST: `token`, `ano`, `tipo`, `numero`, `nome`, `nome_servidor`, `desc_parcial`,
`periodoInicial`, `periodoFinal`, `draw`, `start`, `length`) e `Usuario/Leis/BuscarAnexos` (POST: `token`,
`codigo`). A busca por "FINISA" não acha nada; "operação de crédito" acha. A Lei 4602/2021 não tem anexo no
portal; 4802/2022, 5006/2024 e 4108/2017 têm o texto em `.doc` (mesmo esquema do GED acima).

### 1.6 Onde o dinheiro dos empréstimos foi gasto

**Ainda sem resposta pelo portal.** Coleta por recurso vinculado (`Listar` tipo 7) de 2022 a 2024:

- 2022: R$ 1.960.209,07 pagos com "Recursos de Operações de Crédito". É o único vínculo com esse nome.
- 2023 e 2024: nenhum vínculo de operação de crédito, e o portal devolve **vínculo em branco** em R$ 40,68 mi
  (2023) e R$ 42,74 mi (2024) de empenhos. O dinheiro do FINISA (R$ 31 mi, entrado de 2022 a 2024) não dá para
  rastrear por essa visão. (O `agregar` do coletor recusa área vazia, então esses anos nem passariam no tipo 7.)
- Caminhos a testar (seção 9): `descricaoProjeto` do tipo 6 nos anos 2022–2024 e a origem de recurso das obras
  públicas.

---

## 2. Decisões

- **DE1 — Exceção na R8 (Filipe, 28/11/2026).** Para empenhos do **serviço da dívida** (programa 905), a coleta
  lê `descricaoLinha` em memória e grava **só** o identificador do contrato e o número da parcela. Banco, lei,
  número do contrato e descrição vêm de `config/emprestimos.json`, escrito à mão a partir do portal. O texto
  livre do histórico nunca é gravado, e as chaves proibidas (`nome`, `credor`, `fornecedor`, `descricaoLinha`)
  continuam fora de `data/`. Nenhum outro credor entra.
- **DE2 — Texto neutro.** O site mostra os números e as comparações, sem adjetivo nem opinião ("absurdo",
  "endividada"). Junto vem o contexto oficial do limite legal (RGF), mesmo quando ele relativiza o número.
  É o que dá credibilidade a um site independente.
- **DE3 — Saldo devedor só do relatório oficial, com data.** O site mostra o saldo do último Anexo 16 / RGF,
  com a data de referência e o link. **Nunca** calcula saldo novo (saldo anterior − amortização), porque juros
  capitalizados e correção mudam o valor (R1).
- **DE4 — Comparações só com números do portal e do IBGE**, por soma ou divisão simples (R1): por habitante,
  % do pago no ano, juros comparados com o gasto de cada área no mesmo ano. Comparação com outras cidades
  fica para depois (precisa do SICONFI, que hoje é só conferência, R9).
- **DE5 — Amortização por contrato vem do histórico do empenho.** Como o elemento mistura INSS e precatórios
  (seção 1.3), o total de "outras dívidas" aparece numa linha à parte, sem detalhe.

---

## 3. O que a seção mostra (`#emprestimos`)

Entra no menu entre "Folha" e "Para onde vai". Blocos, de cima para baixo:

1. **Quanto a prefeitura deve.** Saldo dos empréstimos no último RGF (R$ 25,46 mi em 30/06/2026), por habitante
   (R$ 1.170,31) e quantos contratos estão ativos (3). Data e link do RGF.
2. **Juros pagos no ano**, mês a mês (`Barras`, com o mesmo período do ano anterior), por habitante e "de cada
   R$ 100 pagos pela prefeitura, R$ X foram juros". Link "conferir no portal" no elemento de juros.
3. **Os contratos.** Um cartão por contrato: nome, banco, número, lei (link para o portal), valor que entrou e
   quando, parcelas pagas ("26 de 96"), juros pagos e amortizado desde o início, saldo do Anexo 16 com a data,
   rendimento do dinheiro aplicado. O Badesul aparece como encerrado.
4. **O que isso representa para Rolante** (seção 4).
5. **Limite legal.** DC e DCL sobre a RCL contra o limite de 120% do Senado e o alerta de 108%, do último RGF.
6. **Documentos.** Links para o Anexo 16, o RGF Anexo II e IV e as leis.

---

## 4. Comparações com Rolante

Todas por soma ou divisão de valores do portal (R1). Exemplos com 2025, ano fechado (população IBGE 21.752):

| Comparação | Conta | 2025 |
|---|---|---|
| Juros por habitante | juros pagos ÷ população | **R$ 249,99** |
| Saldo devedor por habitante | saldo RGF ÷ população | R$ 1.253,29 (31/12/2025) · R$ 1.170,31 (30/06/2026) |
| Juros no total pago | juros ÷ pago no ano | **R$ 3,99 de cada R$ 100** |
| Juros + amortização no total pago | (juros + amortização de empréstimo) ÷ pago no ano | R$ 6,35 de cada R$ 100 |
| Juros contra o gasto de cada área | juros do ano × pago por função no ano | os juros (R$ 5,44 mi) foram **maiores** que o gasto inteiro com Agricultura (R$ 3,67 mi), Assistência Social (R$ 2,84 mi), Segurança Pública (R$ 2,45 mi), Desporto e Lazer (R$ 2,03 mi) e Cultura (R$ 0,69 mi) |
| Juros contra o valor emprestado | juros pagos ÷ valor que entrou, por contrato | FINISA I: R$ 10,07 mi de juros sobre R$ 20 mi (50,4%) até set/2026 |
| Dívida contra a receita | DC ÷ RCL ajustada (RGF) | 23,46% (limite 120%) |

A lista de áreas mais baratas que os juros é calculada a cada coleta, nunca fixa no texto.

---

## 5. Coletor

### 5.1 `config/emprestimos.json` (novo, escrito à mão)

```json
{
  "contratos": [
    {
      "id": "finisa-1",
      "nome": "FINISA I",
      "banco": "Caixa Econômica Federal",
      "contrato": "0599.574-15",
      "lei": { "numero": "4602/2021", "data": "2021-08-31", "codigo_portal": 8652 },
      "parcelas": 96,
      "historico": ["0599\\.574", "FINISA\\s*I\\b", "FINISA(?!\\s*I)"],
      "receita": ["Empréstimo FINISA$"]
    }
  ],
  "saldos": [
    { "referencia": "2025-12-31", "documento": "Anexo 16 - Dívida Fundada Interna 2025", "ged": "5efdf371-…",
      "por_contrato": { "finisa-1": 1626151501, "finisa-2": 800000000, "finisa-3": 300000000, "badesul": 0 } }
  ],
  "rgf": [
    { "referencia": "2026-06-30", "documento": "RGF Anexo II - 1º semestre de 2026", "ged": "f08c9f10-…",
      "emprestimos": 2545784941, "dc": 2879037961, "dcl": 1201292238, "rcl_ajustada": 12270175516 }
  ]
}
```

Valores em centavos. `saldos` e `rgf` são copiados à mão dos PDFs a cada RGF (janeiro e julho) e Anexo 16
(março). Cada entrada tem o link do documento (R4).

### 5.2 Coleta diária

1. Para cada mês, além dos 4 tipos de hoje, chamar o `Listar` **tipo 6 filtrado pelo programa 905**:
   `{"programa":"905","dinamic":"905","entidade":"0","tipo":"6","ano":"2025","mes":[1]}`. **Testado em
   28/11/2026:** jan/2025 devolve 8 empenhos, os mesmos 8 do tipo 2 com elemento de dívida (R$ 883.137,11 pago
   nos dois). O tipo 6 sem filtro também fecha ao centavo com o totalizador (978 empenhos), mas não é preciso.
   O código do programa vem de `Usuario/Despesas/ListaProgramas` (POST com corpo **JSON**: `{"nome":"","token":…}`).
2. Em memória, cruzar tipo 6 com tipo 2 por `empenho`: o tipo 2 diz se é juros ou amortização, o tipo 6 diz o
   contrato (regex do `config`) e a parcela (`parcela\s*(\d+)\s*/\s*(\d+)`). Conferência: a soma do tipo 6
   filtrado == a soma dos elementos de dívida do tipo 2 no mês.
3. **Conferência nova:** a soma dos juros por contrato no mês == total do elemento "Juros sobre a dívida por
   contrato" no mês. Empenho de juros que não casa com nenhum contrato vai para "não identificado" e gera aviso
   na coleta. Não derruba a coleta: um contrato novo só precisa de uma linha no `config`.
4. Receitas: `ListarReceitas` dos meses do ano corrente, filtrando os códigos `2112…` e `1321…` com FINISA. Os
   anos 2020–2024 entram uma vez, por um script de carga histórica.
5. Gravar em `data/emprestimos/{ano}.json`, uma linha por (data, contrato, tipo):
   `{"d":"2025-01-10","c":"finisa-1","t":"juros","e":…,"l":…,"p":…,"parcela":null}`. Gravar também
   `data/emprestimos/ingressos.json` e o CSV de cada um.
6. `resumo.ts` ganha `emprestimos` no `site.json`: contratos (do `config`), totais por contrato e tipo, juros
   mês a mês por ano, última parcela, saldos, RGF e as comparações da seção 4.

### 5.3 Testes (`coletor/test/`)

- Classificação: os textos reais da seção 1.3 (sem acento, caixa alta, "FINISA" sem número, número de
  contrato) caem no contrato certo. Fixtures sintéticas com esses formatos.
- A soma por contrato fecha com o elemento de juros; o empenho sem contrato vai para "não identificado".
- R8: `data/emprestimos/` não tem `nome`, `credor`, `fornecedor` nem `descricaoLinha`, e não tem texto livre
  (só `c` do `config`).
- Os estornos de receita somam certo (FINISA I = R$ 20.000.000,00; FINISA II = R$ 8.000.000,00).

---

## 6. Mudanças nas regras (`docs/fonte-de-verdade.md`)

- **R8:** acrescentar a exceção DE1 com a data e a autorização.
- **R2:** acrescentar a conferência dos juros por contrato contra o elemento (seção 5.2, passo 3).
- **R4:** o link "conferir" dos contratos abre a tela de Despesas filtrada pelo elemento de juros; o dos saldos
  abre o PDF do Anexo 16 / RGF.
- **Hierarquia (seção 2):** acrescentar Receitas (`ListarReceitas`) e os PDFs da Prestação de Contas como nível
  "documento oficial", copiados à mão e sempre com link.

---

## 7. Ordem de execução

| Passo | O quê | Tempo |
|---|---|---|
| 1 | Testar o filtro de programa no tipo 6 e o fechamento R2 do tipo 6 | 30 min |
| 2 | `config/emprestimos.json` + atualizar `fonte-de-verdade.md` | 1 h |
| 3 | Coletor: tipo 6, cruzamento, classificação, conferência, receitas, carga histórica | 4–6 h |
| 4 | Testes do coletor | 2 h |
| 5 | `resumo.ts` + `site.json` | 1–2 h |
| 6 | Site: seção `#emprestimos` (reaproveita `Barras`, `formatBRL`, `linkPortal`) | 4–6 h |
| 7 | Conferir no navegador e varredura R8 | 1 h |

Total: 1,5 a 2 dias de trabalho. Commit e publicação só com autorização (regra do repositório).

---

## 8. Riscos

| Risco | Resposta |
|---|---|
| O histórico do empenho muda de formato | regex no `config` + aviso de "não identificado"; o total de juros continua certo pelo elemento |
| Tipo 6 não fecha com o totalizador | usar `BuscaPorCodigo` só nos empenhos do programa 905 (poucos por mês) |
| Saldo do `config` fica velho | o site mostra a data de referência; lembrete no plano para janeiro, março e julho |
| Coleta mais lenta (+1 tipo por mês) | ~36 chamadas a mais por coleta, cerca de 1,5 min |
| Texto lido como ataque político | DE2: só números, com o limite legal ao lado |

---

## 9. Depois

- Comparação com municípios do mesmo porte (SICONFI, RGF Anexo 2 de cada um).
- **Onde o dinheiro foi gasto** (seção 1.6): testar `descricaoProjeto` do tipo 6 em 2022–2024 e a origem de
  recurso das obras públicas (`Usuario/ObrasPublicas/ListaOrigemRecursoDetalhesObra`).
- Série histórica do saldo devedor (RGF de 2022 em diante).
