# Inventário inicial do `asa-core`

**Data:** 01/12/2026  
**Task:** `20261201001` — Inventário e estruturação do projeto ASA Core Slim  
**Modo:** somente leitura

## 1. Resumo executivo

O `asa-core` é um ambiente operacional local composto por registros JSON,
scripts PowerShell, um servidor Node.js para painéis e APIs, páginas HTML/JS e
projeções documentais.

O sistema funciona, mas sua autoridade está distribuída por responsabilidade e
há uma distinção importante entre arquivos canônicos, derivados e históricos.
O `ASA Core Slim` deve preservar essa distinção, mas reduzir a dependência de
acesso direto a arquivos pelo navegador e concentrar mutações em uma API.

## 2. Contagem observada

Na leitura de 01/12/2026:

| Indicador | Valor |
|---|---:|
| Tasks no `master_tasklist.json` | 271 |
| Projetos representados no master | 35 |
| Tasks `PLANEJADO` | 13 |
| Tasks `CONCLUIDO` | 229 |
| Logs de tempo | 473 |
| Blocos `PAUSADO` | 281 |
| Blocos `CONCLUIDO` | 189 |
| Blocos `EM_ANDAMENTO` | 1 |

O bloco ativo corresponde à própria task de inventário `20261201001`.

## 3. Fontes de verdade

| Responsabilidade | Fonte atual | Classificação |
|---|---|---|
| Tasks globais e `core_governance` | `registry/global/tarefas_core.json` | primária |
| Tasks de projetos federados | `registry/projects/<projeto>/tasklist.json` | primária |
| Catálogo consolidado | `registry/master_tasklist.json` | derivada |
| Blocos temporais | `registry/time_tracking.json` | primária |
| Continuidade e salvaguardas | `registry/task_details.json` | primária operacional |
| Estado da sessão | `registry/session-state.json` | primária |
| Auditoria de governança | `registry/governance-log.json` | histórico append-oriented |
| Apontamentos/notas | `registry/project_notes.json` | primária do Organizer atual |
| Daily | `dev-desk/dev-docs/Daily_Federated.md` | derivada |
| Inventário de conhecimento | `dev-desk/dev-docs/knowledge-inventory.md` | derivada |

Regra para o Slim: uma projeção nunca deve ser usada para reconstruir ou
alterar diretamente a fonte primária.

## 4. Camadas atuais

### 4.1 Governança

Responsável por sessão, pausa, retomada, fechamento, operações, locks,
backups, journals e sincronização.

Principais componentes:

- `registry/session-state.json`;
- `registry/governance-log.json`;
- `scripts/*-journal-aware.ps1`;
- `scripts/rollback-journal-operation.ps1`;
- `governance/config/verbs.json`;
- `governance/governance-control.md`.

### 4.2 Registro de trabalho

Contém projetos, tasks, subtasks, vínculos, fases, gates e observações.

Há duas formas de armazenamento: tasklists federadas por projeto e a tasklist
global. O master consolida ambas para consumo visual e planejamento.

### 4.3 Tempo

Os writers temporais são implementados principalmente por:

- `register-time-block`;
- `pause-time-block`;
- retomada de sessão/bloco;
- `close-day`;
- `set-task-status`.

As operações usam `time_tracking.json`, mas também podem atualizar tasklist,
task details, sessão, notificações e log de governança.

### 4.4 Writers

Os writers são executados por scripts PowerShell e adapters Node/API. O padrão
mais maduro é:

```text
formulário/painel
  -> adapter HTTP
    -> wrapper journal-aware
      -> writer
        -> fontes autorizadas
        -> backup/journal/replay
```

O fluxo de apontamentos já possui adapters para registro, edição, inativação e
conversão, com validação visual realizada no Kanban.

### 4.5 Projeções e interface

O servidor `scripts/asa-panels-server.js` atende os painéis locais, incluindo o
Kanban. As páginas em `dev-desk/dev-docs/` consomem endpoints e registros
consolidados.

A Daily é renderizada por `scripts/render-daily.ps1` e consolidada pelo sync
federado. Ela não deve ser tratada como banco operacional.

## 5. Dependências principais

```text
registry federado
   -> sync-federated-tasklists.ps1
      -> master_tasklist.json
         -> asa-panels-server.js
            -> kanban.html / viewers / formulários

writers
   -> journals e backups
      -> logs de governança
         -> projeções e auditoria
```

Há ainda uma dependência ambiental relevante: processos Node/PowerShell abertos
mantêm arquivos ou portas locais ocupados. Isso explica parte dos erros de lock,
permissão e leitura observados durante a operação.

## 6. Riscos para a migração

1. **Autoridade duplicada:** o master é indispensável para consumo, mas não é a
   fonte primária de todas as tasks.
2. **Escrita distribuída:** uma operação pode alterar vários JSONs e depender de
   sincronização posterior.
3. **Histórico misturado:** backups, fixtures e artefatos operacionais convivem
   em uma árvore extensa.
4. **Acoplamento de scripts:** vários writers conhecem caminhos físicos e
   detalhes de PowerShell.
5. **Dependência de ambiente:** ACL, processos abertos e encoding afetam a
   execução mesmo quando a regra está correta.
6. **Projeção como expectativa operacional:** o painel e a Daily podem parecer
   fontes de estado, embora sejam derivados.

## 7. Candidatos ao Slim

O primeiro corte recomendado permanece:

1. `apontamento`;
2. `task`;
3. `time-block`;
4. `session`;
5. projeções.

Cada corte deve incluir contrato, armazenamento, writer, journal, API, testes e
projeções mínimas. A migração deve começar em modo de simulação e manter os IDs
legados.

## 8. Decisões desta etapa

- nenhum registro do `asa-core` foi migrado;
- nenhum writer produtivo foi substituído;
- `asa-core` continua sendo a fonte operacional;
- `asa-slim` é o repositório da nova arquitetura e da documentação;
- o primeiro objeto-piloto será escolhido após revisar o contrato atual de
  apontamentos e seus consumidores;
- a próxima etapa é transformar este inventário em uma matriz de dependências e
  fontes de verdade por objeto.
