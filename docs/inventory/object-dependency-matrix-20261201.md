# Matriz de dependências por objeto

**Data:** 01/12/2026  
**Base:** inventário inicial do `asa-core`  
**Modo:** análise estrutural, sem migração

## 1. Visão geral

```mermaid
flowchart TD
  AP[Apontamento] --> WR[Writers]
  AP --> PR[Projeções]
  AP --> TK[Task]
  TK --> TB[Time-block]
  TB --> SS[Session]
  WR --> J[Journal / backup / replay]
  SS --> J
  TK --> J
  TB --> J
  PR --> UI[Kanban / Daily / relatórios]
```

O diagrama representa dependências funcionais, não uma ordem para mover
arquivos. A migração deve ocorrer por objeto completo e por contrato.

## 2. Matriz

| Objeto | Fonte atual | Writers | Consumidores | Dependências | Risco |
|---|---|---|---|---|---|
| `apontamento` | `registry/project_notes.json` | register, update, inactivate, convert | Kanban, Organizer, relatórios | projeto, task opcional, journal, API | médio |
| `task` | tasklist federada/global | register, edit, status, task temporal | Kanban, Daily, Planner, relatórios | projeto, fase, gate, tempo | alto |
| `time-block` | `registry/time_tracking.json` | register, pause, resume, close | Kanban, relatórios, Daily | task, sessão, duração, governança | alto |
| `session` | `registry/session-state.json` | pause, resume, close, reconcile | governança, painéis, retomada | task ativa, salvaguarda, log | alto |
| `project` | manifestos e tasklists | project:init, project:complete, patch | Kanban, catálogo, Planner | tasklist, manifesto, escopo | alto |
| `projection` | arquivos derivados | sync, render, adapters | Kanban, Daily, viewers | todas as fontes acima | médio |

## 3. Objeto-piloto: apontamento

### Contrato atual observado

O apontamento visual possui, no mínimo:

- projeto;
- título;
- conteúdo/detalhes;
- prioridade;
- data final opcional;
- task vinculada opcional;
- status;
- identificador próprio;
- histórico operacional por journal.

### Escritas atuais

```text
formulário Kanban
  -> /api/register-apontamento
     -> register-apontamento-journal-aware.ps1
        -> listener /project-notes
           -> project_notes.json + governance-log.json
```

As operações de edição, inativação e conversão usam adapters separados. A
conversão é multi-alvo porque também altera a tasklist e o histórico de
governança.

### Limite para o Slim

O primeiro contrato do Slim deve tratar a criação, leitura e edição básica de
apontamentos. Inativação e conversão entram depois que o contrato primário e a
idempotência estiverem validados.

## 4. Ordem de migração recomendada

1. `apontamento` — leitura, criação, edição e status;
2. `task` — identidade, projeto e vínculos;
3. `time-block` — ciclo temporal da task;
4. `session` — governança da sessão;
5. `projection` — Kanban, Daily e relatórios.

Essa ordem evita migrar uma projeção antes de haver uma fonte operacional
estável. A conversão de apontamento em task deve aguardar os contratos de ambos
os objetos.

## 5. Dependências que devem virar contratos

Antes da migração, o Slim deve abstrair:

- `TaskRepository`;
- `ApontamentoRepository`;
- `TimeBlockRepository`;
- `SessionRepository`;
- `OperationJournal`;
- `ProjectionPublisher`.

Nenhum desses contratos deve expor caminho físico de arquivo à interface web.

## 6. Critério para iniciar o piloto

O piloto de `apontamento` poderá começar quando houver:

- schema SQLite aprovado;
- contrato HTTP documentado;
- repository testável isoladamente;
- idempotência por `operation_id`;
- exportação para comparação com `project_notes.json`;
- importador em modo dry-run;
- relatório de diferenças;
- rollback ou descarte do banco de teste.

Até esses critérios serem atendidos, o `asa-core` continua sendo a única fonte
operacional.
