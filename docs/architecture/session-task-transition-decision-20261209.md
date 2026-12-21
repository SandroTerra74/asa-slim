# Decisão de transição sessão, task e bloco — 09/12/2026

**Task de origem:** `20261201001`  
**Estado:** definição conceitual para revisão de A/E  
**Escopo:** sessão, task, bloco de tempo, continuidade e falha parcial  
**Restrição:** este documento não autoriza writer, migração ou transferência de autoridade.

## 1. Decisão resumida

O Slim deve tratar sessão, task e bloco como objetos distintos, com autoridades distintas e comandos compostos somente quando o contrato declarar essa composição.

| Objeto | Autoridade operacional | O que representa |
|---|---|---|
| Sessão | `SESSION-CURRENT` / estado de sessão | Contexto global de governança retomado. |
| Task | tasklist canônica do projeto | Ciclo de vida da unidade de trabalho. |
| Bloco | registro de time tracking | Intervalo efetivamente trabalhado. |
| Continuidade | registro de salvaguarda da task | Decisões, pendências, evidências e próxima ação. |
| Journal | registro da operação | Intenção, preflight, mudanças, resultado, replay e recuperação. |

Um ponteiro de task na sessão não prova a existência de bloco aberto. A existência do bloco é a única evidência de trabalho temporal em curso.

## 2. Contrato dos comandos

### `governance:retomar`

- retoma o contexto da sessão;
- coloca a sessão em `ATIVO`;
- não escolhe task automaticamente;
- não abre bloco;
- pode deixar `task_ativa` como ponteiro contextual, desde que isso seja expresso como observação e não como trabalho em andamento;
- deve retornar estado e necessidade de seleção operacional.

### `retomar:task` / `task:retomar`

- exige task elegível e salvaguarda lida;
- verifica que não existe outro bloco aberto;
- abre um novo bloco para a task selecionada;
- coloca a task em `EM_ANDAMENTO`;
- atualiza o ponteiro da sessão para a task;
- registra a continuidade anterior como `resumo_anterior`;
- gera journal e recibo da operação.

### `pausar:task` / `task:pausar`

- exige bloco aberto da task;
- fecha o intervalo corrente;
- calcula duração e preserva o bloco no histórico;
- coloca a task em `PAUSADO`;
- registra nova salvaguarda;
- não deve apagar atividade já ocorrida no dia.

### `governance:pausa`

- coordena a pausa do contexto global;
- fecha o bloco aberto, quando houver;
- coloca a sessão em `PAUSA_LOGICA`;
- preserva o ponteiro e a continuidade necessários para retomada;
- não deve converter ausência de bloco em erro automaticamente.

### `governance:close_day`

- coordena o fechamento do ciclo diário;
- trata blocos abertos conforme a política de fechamento;
- consolida a Daily e as projeções;
- coloca a sessão em `PAUSA_CONSOLIDADA`;
- limpa o ponteiro de task quando o contrato de sessão consolidada assim exigir;
- registra recibo único e executa sync federado.

## 3. Regras de estado

1. `session.estado = ATIVO` sem bloco aberto é válido e deve ser uma observação, não um bloqueio.
2. Se existir bloco aberto, ele deve corresponder à task em foco da sessão.
3. Nunca pode existir mais de um bloco aberto no escopo operacional.
4. Atividade no dia é uma projeção do histórico de blocos; não é sinônimo de `EM_ANDAMENTO`.
5. `PAUSADO` da task e `PAUSA_LOGICA` da sessão são estados diferentes.
6. O status do projeto é independente do status temporal da task.
7. Uma task pausada pode ser retomada somente após leitura da salvaguarda.

## 4. Protocolo de falha parcial

Todo comando composto deve seguir esta sequência:

```text
preflight
  → fingerprint das fontes
  → backup dos alvos
  → journal PRE_MUTATION
  → execução dos writers subordinados
  → registro das mudanças
  → journal COMMITTED_SYNC_PENDING
  → sync
  → journal RECONCILED
```

Se uma etapa falhar:

- não escolher uma fonte vencedora por inferência;
- não corrigir automaticamente sessão, task ou bloco;
- registrar `SALVAGE_BLOCKED` ou equivalente no journal;
- preservar hashes, backups, stdout, stderr e mudanças efetivas;
- exigir reconciliação antes de retry;
- permitir rollback somente após verificar que os hashes esperados ainda correspondem.

## 5. Consequências

- O Slim não deve usar o writer isolado de bloco para simular uma retomada completa de task.
- O executor de retomada de task precisa coordenar task, bloco, sessão, continuidade, journal e projeções.
- O dry-run de reconciliação permanece somente leitura.
- A sessão ativa sem bloco não deve gerar autocorreção nem bloquear o operador.
- A promoção do Slim como autoridade continua fora deste gate; durante a migração, o `asa-core` permanece fonte operacional.

## 6. Critérios para o próximo gate

- A/E confirmar a hierarquia dos comandos.
- A/E confirmar se `task_ativa` deve permanecer preenchida durante sessão ativa sem bloco.
- Definir o contrato do executor composto de `retomar:task`.
- Criar cenários de teste para sucesso, replay, falha antes da mutação, falha parcial e sync pendente.
- Somente depois avaliar alteração de writer, schema ou migração.

## 7. Referências

- `docs/inventory/session-transitions-20261207.md`
- `docs/acceptance/session-contract-gate-20261208.md`
- `docs/acceptance/reconcile-session-policy-gate-20261202.md`
- `docs/writers/reconcile-session-dry-run.md`
- `docs/architecture/operational-executors-and-migration-pipeline-g3-20261208.md`
- `SIMFRETE_2026/asa-core/registry/session-state.json`
- `SIMFRETE_2026/asa-core/registry/time_tracking.json`

