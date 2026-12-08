# Contrato de integridade referencial do SQLite v1

**Status:** PROPOSTA
**Data:** 08/12/2026
**Escopo:** ASA Core Slim / migracao definitiva do dominio operacional

## Objetivo

Definir o modelo relacional minimo para que o SQLite deixe de depender apenas
de vinculos textuais e possa ser considerado base operacional do Slim.

Esta proposta nao altera o banco atual. A implementacao dependera de gate
proprio, backup, migracao de schema e validacao pos-migracao.

## Entidades e chaves

### `projects`

- chave primaria: `id`;
- representa projetos e escopos operacionais, inclusive `gestao`;
- registros em quarentena continuam sendo representados por estado de
  reconciliacao, nao por projeto ficticio.

### `tasks`

- chave primaria: `id`;
- novo campo: `project_id`;
- `project_id` referencia `projects(id)`;
- `project_id` sera obrigatorio para tasks normalizadas;
- tasks em `QUARENTENA` poderao manter `project_id = NULL` ate resolucao;
- `parent_task_id` referencia `tasks(id)` e aceita `NULL`.

### `time_blocks`

- chave primaria: `id`;
- `task_id` referencia `tasks(id)`;
- o projeto do bloco sera derivado da task e mantido apenas como campo legado
  durante a transicao;
- nenhum bloco normalizado podera apontar para task inexistente.

### `apontamentos`

- `task_id`, quando informado, referencia `tasks(id)`;
- `task_ids` nao devera permanecer como JSON autoritativo;
- novo relacionamento: `apontamento_tasks(apontamento_id, task_id)`;
- `task_ids` podera ser mantido temporariamente para compatibilidade e depois
  marcado como derivado.

### `project_status_state` e `project_status_history`

- `project_id` referencia `projects(id)`;
- nao criar estado de projeto sem projeto correspondente.

### `task_reconciliation_state`

- `task_id` referencia `tasks(id)`;
- a classificacao de reconcilicao nao cria uma task nova.

## Quarentena

A quarentena nao deve ser resolvida criando um projeto ficticio chamado
`QUARENTENA`. O modelo deve preservar:

- `tasks.reconciliacao_status = 'QUARENTENA'`;
- `tasks.project_id = NULL`;
- `task_reconciliation_state.rationale` e referencias de origem;
- bloqueio de uso operacional da task ate revisao.

## Ordem da migracao

1. congelar o contrato e gerar backup;
2. auditar todos os vinculos atuais;
3. adicionar `project_id` em modo transitorio;
4. preencher `project_id` para tasks normalizadas;
5. criar e preencher `apontamento_tasks`;
6. reconstruir as tabelas SQLite com as FKs declaradas;
7. validar órfãos, duplicidades e contagens;
8. adaptar writers e projections;
9. executar sync e validação visual;
10. promover o schema somente após gate de aceite.

## Regras de exclusao e atualizacao

- `projects`: `ON DELETE RESTRICT`;
- `tasks`: `ON DELETE RESTRICT` para projetos;
- `tasks.parent_task_id`: `ON DELETE SET NULL` somente se aprovado pelo
  contrato de histórico;
- `time_blocks.task_id`: `ON DELETE RESTRICT`;
- `apontamento_tasks`: `ON DELETE CASCADE` apenas para a tabela associativa;
- nenhum cascade devera apagar histórico operacional.

## Critérios de aceite

- zero task normalizada sem `project_id`;
- zero bloco sem task correspondente;
- zero apontamento com task inexistente;
- zero estado de projeto sem projeto correspondente;
- zero duplicidade de IDs;
- contagens preservadas antes e depois;
- writers e painéis operando contra as FKs;
- quarentena preservada sem inferência ou descarte.
