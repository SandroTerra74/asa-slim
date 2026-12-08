# G3 — Executores operacionais e pipeline de migração

**Data:** 08/12/2026
**Status:** PROPOSTA ARQUITETURAL
**Objetivo:** preparar o `asa-slim` para a migração operacional completa
**Fonte durante a preparação:** `asa-core`

## 1. Princípio arquitetural

O Slim não deve reproduzir a acumulação histórica do `asa-core`. A arquitetura
alvo separa:

- executores: comandos de negócio com intenção e ciclo próprio;
- functions: operações atômicas ou especializadas chamadas pelos executores;
- repositories: persistência e integridade referencial;
- journal: operação, replay, auditoria e recuperação;
- projections: consultas derivadas, sem autoridade própria;
- adapters: leitura/escrita temporária de fontes externas ou legadas.

Nenhuma projection deve executar mutação. Nenhuma function deve assumir a
coordenação completa de um fluxo multiobjeto.

## 2. Hierarquia de execução

```text
comando canônico
    -> executor
        -> preflight
        -> functions de domínio
        -> repositories/transação
        -> journal/recibo
        -> projections
        -> resultado operacional
```

### 2.1 `project:init`

É um executor obrigatório do Slim. Deve criar um projeto operacional completo:

- projeto e manifesto;
- tasklist inicial;
- task inicial, quando aplicável;
- estrutura documental mínima;
- journal de criação;
- projeção do catálogo.

Functions esperadas:

```text
function:validate-project-identity
function:build-project-scaffold
function:create-initial-task
function:write-project-manifest
function:record-project-init
```

O executor deve ser idempotente, exigir preflight e recusar colisão com projeto
existente.

### 2.2 `governance:close_day`

É um executor de orquestração do ciclo diário. Não substitui os writers
unitários de bloco, sessão ou status.

Functions esperadas:

```text
function:preflight-session
function:close-open-time-block
function:finalize-session
function:refresh-task-and-project-state
function:record-close-day
function:publish-projections
```

O resultado deve ser um recibo único, contendo as operações internas, seus
resultados, eventuais falhas parciais e a possibilidade de replay.

### 2.3 `note:convert`

É um executor multiobjeto, não uma atualização simples de apontamento.

Functions esperadas:

```text
function:validate-note-conversion
function:create-task-from-note
function:link-note-task
function:mark-note-converted
function:record-note-conversion
function:publish-projections
```

O executor deve tratar explicitamente nota já vinculada, projeto inválido,
replay, falha de criação da task e falha de atualização do apontamento.

## 3. Pipeline de migração

O `sync-federated-tasklists` não será transplantado como unidade monolítica.
Será substituído, progressivamente, por uma pipeline com fronteiras explícitas:

```text
1. source adapters
       |
2. snapshot e fingerprint
       |
3. reconciliation engine
       |
4. domain loaders
       |
5. transaction + journal
       |
6. projection builders
       |
7. validation gates
       |
8. migration receipt
```

### 3.1 Source adapters

Responsáveis apenas por ler fontes do Core ou formatos legados:

- tasklists de projeto;
- `master_tasklist.json`;
- time tracking;
- session state;
- project notes;
- estados e históricos de projeto.

Não devem decidir autoridade nem corrigir dados.

### 3.2 Snapshot e fingerprint

Devem registrar:

- fonte;
- data/hora;
- contagem;
- hash/fingerprint;
- versão do contrato;
- referência do operador e da operação.

### 3.3 Reconciliation engine

Compara fonte e destino por identidade, vínculo e conteúdo. Seus resultados
devem ser classificados como:

- `NEW`;
- `REPLAY`;
- `MATCH`;
- `FIELD_MISMATCH`;
- `SOURCE_ONLY`;
- `TARGET_ONLY`;
- `QUARANTINE`.

Nenhuma divergência deve ser sobrescrita sem política explícita.

### 3.4 Domain loaders

Persistem por domínio, respeitando FKs, invariantes e ordem de dependência:

```text
projects
  -> tasks
      -> time_blocks
      -> apontamentos/vínculos
  -> project_status
  -> session
```

### 3.5 Journal e recibo

Toda operação deve registrar intenção, preflight, mudanças, resultado,
replayabilidade, backup e erro. O journal não deve ser apenas um log textual:
deve permitir reconstruir o estado da operação.

### 3.6 Projections

Kanban, Daily, KI Viewer, Reports e consultas de projeto devem ser recalculados
a partir do Slim depois da carga. Não devem ser tratados como fontes paralelas.

## 4. Cutover para o Slim

O objetivo é migração operacional completa, sem coexistência permanente de
autoridades.

```text
preparação no Slim
    -> operação sombra contra snapshots do Core
    -> reconciliação final
    -> congelamento de escritas no Core
    -> carga final e validação
    -> promoção do Slim
    -> Core histórico/fallback controlado
```

O cutover só pode ocorrer quando os domínios críticos tiverem contrato,
executor, functions, validação e rollback definidos.

## 5. Cenários comportamentais do G3

| Cenário | Resultado esperado |
|---|---|
| `project:init` novo | scaffold completo, task inicial, journal e projeção |
| `project:init` repetido | `REPLAY` ou conflito explícito, sem duplicação |
| `close_day` com bloco aberto | bloco tratado conforme política, sessão finalizada e recibo único |
| `close_day` sem bloco aberto | resultado idempotente, sem mutação indevida |
| falha em function de `close_day` | journal de falha parcial e recuperação definida |
| `note:convert` válida | task criada, vínculo persistido e nota marcada |
| `note:convert` repetida | `REPLAY`, sem nova task |
| nota já convertida | bloqueio ou override explícito |
| divergência Core/Slim | relatório de reconciliação, sem sobrescrita silenciosa |
| cutover interrompido | rollback ou retomada pelo receipt da operação |

## 6. Critérios do G3

O G3 estará pronto para aceite quando:

- executores e functions tiverem fronteiras documentadas;
- os três executores críticos tiverem contrato de entrada/saída;
- cenários normais, replay, erro e recuperação forem testáveis;
- a pipeline tiver recibo e ponto de rollback;
- não houver dependência de uma sincronização monolítica;
- o plano de cutover estiver separado da operação cotidiana.

Este documento não implementa os executores. Ele define o desenho que deverá
ser convertido em contratos, testes e writers nos gates seguintes.
