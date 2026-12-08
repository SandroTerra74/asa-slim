# Análise interseccional de dependências — G4

**Data:** 08/12/2026
**Base:** backlog G4 e arquitetura G3
**Objetivo:** verificar se a ordem textual da Onda A é segura para implementação.

## 1. Resultado da varredura

A ordem originalmente listada não deve ser executada literalmente. Existe uma
fundação transversal que não aparece como item próprio:

```text
executor kernel
  -> operation journal
  -> receipt
  -> replay
  -> fronteira transacional
  -> funções de domínio
```

O Slim já possui journal, writers e persistência relacional, mas cada operação
unitária persiste individualmente. Isso é suficiente para writers simples, mas
não prova atomicidade para `project:init`, `close-day` ou `note:convert`.

## 2. Dependências por item da Onda A

| Item | Depende de | Habilita | Risco se iniciado cedo |
|---|---|---|---|
| G4-A01 `project:init` | projeto, task, manifesto, journal, scaffold | Blackboard e Dashboard com projetos novos | criar scaffold sem transação/replay comum |
| G4-A02 `governance:close_day` | sessão, bloco, status, journal, receipt | operação diária e cutover | fechar parte do estado e deixar sessão inconsistente |
| G4-A03 reconciliação final | adapters, snapshot, identidade, FKs | sync e carga final | sobrescrita ou classificação incompleta |
| G4-A04 sincronização incremental | G4-A03, loaders e receipts | operação assistida | transformar importação em falsa fonte de autoridade |
| G4-A05 contrato de sessão | task, bloco, salvaguarda, journal | `close-day` e retomada | reproduzir ambiguidades do Core |

## 3. Ordem recomendada

### F0 — fundação transversal

Preparar antes dos itens funcionais:

- `ExecutorContext` com `operation_id` e `requested_by`;
- preflight comum;
- receipt comum;
- estados `RECEIVED`, `COMMITTED`, `FAILED`, `REPLAY`;
- unidade transacional ou compensação explícita;
- journal para operação composta;
- teste de replay e falha parcial.

### F1 — `project:init`

É o primeiro executor funcional adequado porque possui fronteira relativamente
clara e não depende do ciclo temporal da sessão. Deve começar em banco/fixture
isolado e só depois tocar o catálogo operacional.

### F2 — contrato de sessão

`G4-A05` deve preceder o `close-day`. A sessão é o ponto que conecta task ativa,
bloco aberto, retomada e salvaguarda.

### F3 — `governance:close_day`

Com a sessão definida, o executor pode orquestrar os writers de bloco, sessão,
status e journal sem inventar novas semânticas.

### F4 — reconciliação final

`G4-A03` deve consolidar identidade, vínculos e diferenças antes de transformar
a importação em rotina operacional.

### F5 — sincronização incremental

`G4-A04` vem depois da reconciliação. Sua responsabilidade será ingestão,
reconciliação, carga e projeção; não deverá assumir autoridade antes do
cutover.

## 4. Ordem resultante

```text
F0 foundation executor/journal/receipt/transaction
  -> F1 G4-A01 project:init
  -> F2 G4-A05 session contract
  -> F3 G4-A02 governance:close_day
  -> F4 G4-A03 final task reconciliation
  -> F5 G4-A04 incremental synchronization
  -> G4-B01 note:convert
  -> G4-B03 Blackboard
  -> G4-B04 ticket dispatch
  -> G4-C01 Dashboard
```

`G4-B02` pode acompanhar `G4-B01`. Planner, notificações, documentos e
melhorias visuais permanecem posteriores.

## 5. Decisão recomendada

Não iniciar pelo sync. Não iniciar pelo Dashboard. Não iniciar pelo
`close-day` antes de formalizar sessão e operação composta.

O primeiro trabalho implementável é a fundação F0, seguido de
`project:init` em ambiente controlado. Essa ordem reduz retrabalho e evita
criar executores que dependam de uma arquitetura de persistência diferente da
que será usada no cutover.

## 6. Critério para avançar ao primeiro item

Antes de implementar F1, deve existir:

- contrato do executor;
- receipt de sucesso e falha;
- replay idempotente;
- rollback ou compensação definida;
- fixture de projeto novo;
- teste sem alteração da fonte do `asa-core`.
