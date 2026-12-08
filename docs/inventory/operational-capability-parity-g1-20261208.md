# G1 — Inventário de capacidades operacionais

**Data:** 08/12/2026
**Escopo:** `asa-core` × `asa-slim`
**Status do gate:** INVENTÁRIO PRODUZIDO — aguardando revisão para G2
**Fonte operacional durante a análise:** `asa-core`

## Objetivo do G1

Registrar quais capacidades são observáveis em cada ambiente e onde estão suas
implementações, sem concluir ainda que existe paridade comportamental.

`Implementação observada` significa que há um script, writer, endpoint,
repositório ou projeção identificável. Não significa que os contratos, efeitos
colaterais ou regras sejam equivalentes.

## Inventário por capacidade

### Projetos e status

| ID | Capacidade | `asa-core` | `asa-slim` | Cobertura observada | Evidência / lacuna |
|---|---|---|---|---|---|
| P-01 | catálogo de projetos | manifests, tasklists e registros de projeto | `project-repository`, `project-query-service`, tabela `projects` | ambos | comparar campos, aliases e autoridade |
| P-02 | inicialização/registro de projeto | scripts de projeto e manifests | importadores de catálogo; não há writer operacional equivalente identificado | parcial | mapear comando canônico do Core |
| P-03 | consulta de projetos | painéis e APIs do Core | `/projects`, `/api/projects` | ambos | comparar filtros, limites e quarentena |
| P-04 | status operacional | regras e registros de status do Core | `project_status_state.status` | ambos | comparar transições e eventos autorizados |
| P-05 | status administrativo | `WAITING_REVIEW` e decisões de governança | `administrative_status`, histórico e UI | ambos | verificar ciclo completo de revisão |
| P-06 | histórico de status | registros e scripts de histórico/sync | `project_status_history` e queries | ambos | comparar granularidade e autoridade |
| P-07 | reclassificação humana | Redmine/governança e scripts de revisão | scripts `review-project-status`/`defer-project-status-review` | parcial | comparar evidência, ator e efeitos |

### Tasks

| ID | Capacidade | `asa-core` | `asa-slim` | Cobertura observada | Evidência / lacuna |
|---|---|---|---|---|---|
| T-01 | registrar task | tasklists, writers e scripts `register-task*` | `RegisterTaskWriter`, `TaskRepository` | ambos | comparar journal e autoridade |
| T-02 | atualizar task | `set-task-status`, scripts de atualização e tasklists | `UpdateTaskWriter`, repository | ambos | comparar campos editáveis e efeitos |
| T-03 | alterar status da task | `set-task-status.ps1` e comandos de governança | `ChangeTaskStatusWriter` | ambos | validar guardas e relação com bloco aberto |
| T-04 | tasklist por projeto | tasklists federadas e `master_tasklist.json` | tabela `tasks` e importadores | ambos | comparar fonte e forma de agrupamento |
| T-05 | parent task/WBS | schemas e tasklists do Core | `parent_task_id`, `wbs_id` e FK | parcial | comparar regras de hierarquia |
| T-06 | reconciliação de tasks | `sync-federated-tasklists.ps1` e validadores | import/dry-run/reconcile e `task_reconciliation_state` | ambos | comparar tratamento de replay e divergência |
| T-07 | quarentena | registros e salvaguardas do Core | `reconciliacao_status=QUARENTENA`, `project_id=NULL` | ambos | validar bloqueio operacional no Slim |

### Blocos de tempo e sessão

| ID | Capacidade | `asa-core` | `asa-slim` | Cobertura observada | Evidência / lacuna |
|---|---|---|---|---|---|
| B-01 | abrir bloco | `register-time-block.ps1` e variante journal-aware | `RegisterTimeBlockWriter` | ambos | comparar guardas de sessão/task |
| B-02 | pausar bloco | `pause-time-block.ps1` e journal-aware | `PauseTimeBlockWriter` | ambos | comparar fechamento e status resultante |
| B-03 | retomar bloco | `resume-session.ps1`/scripts de retomada | `ResumeTimeBlockWriter` | parcial | separar retomada de sessão e bloco |
| B-04 | fechar bloco | `close-day.ps1`, close/revert e scripts de tempo | `CloseTimeBlockWriter` | parcial | comparar close-day e fechamento unitário |
| B-05 | suspender/reverter bloco | scripts `suspend`/`revert-time-block` | `SuspendTimeBlockWriter` | parcial | confirmar semântica e histórico |
| B-06 | validar continuidade temporal | `validate-session-state`, `validate-task-continuity` | `reconcile-session-dry-run`, reconciliações | ambos | comparar diagnósticos e correções |
| S-01 | sessão ativa | `session-state.json`, `retomar`, salvaguarda | `session-repository`, save/reconcile writers | ambos | comparar autoridade e recuperação |
| S-02 | close-day | `close-day.ps1` e journal-aware | não identificado como comando equivalente único | parcial | mapear composição necessária no Slim |
| S-03 | salvaguarda/retomada | salvaguardas e `governance:retomar` | sessão/journal parcial | parcial | comparar continuidade entre processos |

### Apontamentos

| ID | Capacidade | `asa-core` | `asa-slim` | Cobertura observada | Evidência / lacuna |
|---|---|---|---|---|---|
| A-01 | registrar apontamento | `project_notes.json` e adapters | `RegisterApontamentoWriter` | ambos | comparar contrato e IDs |
| A-02 | editar apontamento | adapters e listeners do Core | `UpdateApontamentoWriter` | ambos | comparar campos e journal |
| A-03 | inativar apontamento | adapter de inativação | `InactivateApontamentoWriter` | ambos | validar efeito e reversibilidade |
| A-04 | vincular task | campo/contexto histórico do Core | `task_id` + `apontamento_tasks` | parcial | relação relacional recém-criada |
| A-05 | converter em task | conversão multi-alvo no Core | `ConvertApontamentoWriter` | parcial | comparar efeitos em task, note e journal |

### Governança, importação e projeções

| ID | Capacidade | `asa-core` | `asa-slim` | Cobertura observada | Evidência / lacuna |
|---|---|---|---|---|---|
| G-01 | journal operacional | governance journal, receipts e backups | `operation_journal` e writers | parcial | comparar estados de falha e replay |
| G-02 | dry-run | scripts `validate`, `run`, `sync` e salvaguardas | dry-runs por writer/import/reconcile | ambos | comparar pré-condições e relatórios |
| G-03 | replay/idempotência | IDs, journal-aware e sync | `operation_id`, replay e receipts | parcial | validar por capacidade, não só por writer |
| G-04 | backup/rollback | backups, rollback e close-day | backups de migração e banco | parcial | definir rollback operacional do Slim |
| G-05 | sincronização federada | `sync-federated-tasklists.ps1`, `sync.ps1` | importadores e reconciliações incrementais | parcial | definir rotina e direção da sincronização |
| X-01 | Kanban | painéis do Core | `KanbanProjection`, `/` e API | ambos | gate de projeções aprovado no recorte atual |
| X-02 | Daily | render/query do Core | `DailyProjection`, `/daily` | ambos | ampliar comparação de filtros |
| X-03 | KI Viewer | viewer e dados do Core | `KiViewerProjection`, `/ki-viewer` | ambos | gate aprovado no recorte atual |
| X-04 | relatórios | relatórios do Core | `ReportsProjection`, `/reports` | ambos | comparar métricas e limites |
| X-05 | consulta de governança | APIs/painéis do Core | `GovernanceQueryService`, `/governance` | parcial | comparar autoridade e dados exibidos |

## Resumo do inventário

- 38 capacidades catalogadas;
- 7 capacidades de projetos/status;
- 7 capacidades de tasks;
- 9 capacidades de blocos/sessão;
- 5 capacidades de apontamentos;
- 10 capacidades de governança/projeções.

Os termos “ambos” e “parcial” indicam presença observada, não paridade. A
classificação formal prevista no contrato de paridade será feita no G2, após
confirmar entradas, saídas, efeitos persistidos e regras de erro.

## Pendências que bloqueiam o G2

1. confirmar se `close-day` será uma capacidade composta no Slim ou um comando
   próprio;
2. mapear o contrato de autoridade do `asa-core` para cada writer;
3. executar cenários equivalentes de sessão, conversão e replay;
4. comparar filtros e métricas das projeções além do recorte já aprovado;
5. confirmar a rotina operacional de reconciliação incremental.

## Critério de aceite do G1

O G1 estará pronto para aceite quando cada capacidade crítica tiver:

- identificador estável;
- fonte e destino localizados;
- consumidor identificado;
- evidência ou lacuna explícita;
- proprietário do próximo esclarecimento.
