# G3 — Inventário de painéis, writers e funcionalidades-alvo

**Data:** 08/12/2026
**Status:** BASELINE DE ESCOPO — proposta para revisão
**Objetivo:** definir o que deverá ser recriado no `asa-slim` para a migração
operacional completa.

## 1. Regra de escopo

O painel não é a unidade de migração. A unidade correta é:

```text
painel -> capacidade -> comando -> executor -> functions -> persistência -> projeção
```

Uma tela só poderá ser considerada migrada quando suas capacidades operacionais
e seus efeitos de governança também estiverem cobertos.

## 2. Painéis e funcionalidades-alvo

| Painel/domínio | Situação no Core | Slim atual | Alvo da migração | Prioridade arquitetural |
|---|---|---|---|---|
| Dashboard geral | composição de painéis, estado diário e navegação | não há dashboard unificado equivalente | recriar como shell de projeções e alertas | alta |
| Kanban | tarefas, apontamentos e ações | Kanban e API de projeção | manter e ampliar writers | alta |
| Daily | atividade diária e consolidação federada | Daily read-only | recriar como projeção derivada | alta |
| KI Viewer | visão analítica e diagnóstico | KI Viewer validado | manter, ampliar diagnósticos | média |
| Relatórios | horas, blocos e distribuições | Reports validado | manter e comparar métricas | média |
| Projetos | catálogo, aliases e consulta | Projects read-only | incluir `project:init`, consulta e manutenção | alta |
| Status de projetos | status operacional/administrativo | consulta e histórico | incluir transições e revisão | alta |
| Apontamentos | criação, edição, arquivamento, resolução e conversão | writers básicos existentes | completar contrato multiobjeto | alta |
| Blackboard | tickets, edição e dispatch | não identificado como domínio completo | recriar como domínio operacional | alta |
| Planner | planos diários e referências de tasks | não há planner operacional equivalente | recriar após contratos de task/sessão | média |
| Notificações | criação, leitura e alertas | não há domínio operacional completo | recriar como domínio derivado/administrativo | média |
| Governança | journal, salvaguarda, diagnóstico e comandos | serviços parciais | recriar como camada transversal | alta |
| Documentos | atualização contextual de documentos | não há writer equivalente | avaliar após Blackboard e projetos | baixa/média |
| WCC/Organizer | roteamento de ações e adapters | não há equivalente completo | substituir por executores e API de comando | alta |

## 3. Writers identificados no Core

### Apontamentos

| Ação canônica | Destino | Writer/adapter observado | Alvo no Slim |
|---|---|---|---|
| `note:create` | project notes/Kanban | `project-notes:create` | `RegisterApontamentoExecutor` |
| `note:update` | project notes/Kanban | `project-notes:update` | `UpdateApontamentoExecutor` |
| `note:archive` | project notes/Kanban | `project-notes:archive` | `ArchiveApontamentoExecutor` |
| `note:resolve` | project notes/Kanban | `project-notes:resolve` | `ResolveApontamentoExecutor` |
| `note:convert` | notes + tasklist | `project-notes:convert` | `ConvertApontamentoExecutor` |

### Blackboard

| Ação canônica | Destino | Writer/adapter observado | Alvo no Slim |
|---|---|---|---|
| `ticket:create` | Blackboard/Kanban | `blackboard:ticket-create` | `CreateTicketExecutor` |
| `ticket:edit` | Blackboard/Kanban | `blackboard:ticket-edit` | `UpdateTicketExecutor` |
| `ticket:dispatch` | task/session autorizadas | `blackboard:ticket-dispatch` | `DispatchTicketExecutor` |

### Tasks e projetos

| Ação canônica | Destino | Writer/adapter observado | Alvo no Slim |
|---|---|---|---|
| `task:create` | tasks/Kanban | `tasks:create` | `RegisterTaskExecutor` |
| `task:start` | task/time/session/journal | `tasks:start` | `StartTaskExecutor` |
| `task:resume` | task/time/session/journal | `tasks:resume` | `ResumeTaskExecutor` |
| `project:init` | intake/projeto | `intake:project-init` | `ProjectInitExecutor` |
| `project:complete` | projeto/manifesto | catálogo de verbos do Core | `CompleteProjectExecutor` |

### Planner, governança e suporte

| Ação canônica | Destino | Writer/adapter observado | Alvo no Slim |
|---|---|---|---|
| `planner:plan` | planner/Kanban | `planner:plan` | `CreatePlanExecutor` |
| `notification:create` | notifications/Kanban | `notifications:create` | `CreateNotificationExecutor` |
| `document:update` | document/Kanban | `document:update` | `UpdateDocumentExecutor` |
| `drift:resolve` | Kanban/Daily/governança | `kanban:drift-resolve` | `ResolveDriftExecutor` |
| `diagnostic:check-core` | diagnóstico | read-only | `CoreDiagnosticQuery` |
| `diagnostic:traceability` | rastreabilidade | read-only | `TraceabilityQuery` |

## 4. Capacidade já existente no Slim

O Slim já possui, em diferentes níveis:

- writers de apontamento;
- writers de task;
- writers de bloco de tempo;
- writers de sessão;
- queries de projetos/status;
- projeções Kanban, Daily, KI Viewer e Reports;
- journal e reconciliação;
- contratos relacionais.

Isso representa fundação técnica, não cobertura integral do produto.

## 5. Lacunas de implementação mais importantes

1. dashboard unificado;
2. Blackboard como domínio persistido;
3. Planner como domínio operacional;
4. notifications como domínio completo;
5. `project:init` e demais executores de projeto;
6. `governance:close_day` como executor composto;
7. pipeline de sync/reconciliação com autoridade e cutover;
8. writers de documento e ações WCC/Organizer;
9. matriz de testes por painel e por executor.

## 6. Ordem arquitetural recomendada

```text
fundação relacional/journal
  -> projetos/tasks/tempo/sessão
  -> apontamentos e Blackboard
  -> governança/close-day
  -> Planner/notificações
  -> dashboard unificado
  -> documentos e integrações auxiliares
  -> cutover completo
```

O dashboard deve ficar depois das projeções e dos domínios operacionais. Ele é
uma composição final, não a primeira funcionalidade a ser portada.

## 7. Critério de encerramento desta frente G3

Esta frente estará encerrada quando cada ação canônica tiver:

- domínio proprietário;
- executor-alvo;
- functions necessárias;
- persistência e journal definidos;
- painel consumidor identificado;
- classificação de migração;
- cenário de validação.

Este documento define o escopo-alvo. Não autoriza ainda a implementação dos
writers nem o cutover.
