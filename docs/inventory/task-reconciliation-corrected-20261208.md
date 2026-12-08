# Reconciliacao corrigida de tasks - 08/12/2026

## Escopo

Este documento corrige o inventario preliminar que comparava apenas as tasklists por projeto. Nesta rodada, a fonte global `registry/global/tarefas_core.json` foi incluida somente para `core_governance`, conforme a excecao historica registrada no `asa-core`.

## Resultado

| Classificacao | Quantidade | Tratamento |
|---|---:|---|
| `SOURCE_AND_TARGET` | 96 | Tasklist propria de `core_governance` materializada e validada |
| `SLIM_SCOPE_TASKLIST_GAP` | 1 | Preservar como task do escopo asa_core_slim |
| `HISTORICAL_RECURRING_TRACKING` | 1 | Preservar como historico recorrente do projeto Assets |
| `GESTAO_ACTIVITY_SCOPE` | 10 | Preservar como atividade do escopo gestao |
| `SOURCE_AND_TARGET` | 156 | Sem divergencia de presenca |
| `FIELD_MISMATCH` | 8 | Preservar valores ate decisao |
| `SOURCE_ONLY` | 1 | Avaliar importacao futura |

## Regra aplicada as 96 tasks

As 96 tasks continuam pertencendo a `core_governance`. A migracao materializou a tasklist propria, preservando IDs, descricoes, status, datas e referencias. A fonte global nao possui mais tasks de `core_governance`.

As 12 tasks inicialmente classificadas de forma generica como `TARGET_ONLY_LEGACY` foram contextualizadas: uma pertence ao Slim, uma e historico recorrente de `Assets` e dez pertencem ao escopo administrativo `gestao`.

O SQLite recebeu somente a classificacao auxiliar na tabela `task_reconciliation_state`. A quantidade de tasks permaneceu em 272.

## Pendencia posterior

As 12 tasks nao devem ser tratadas como um conjunto homogeneo de legado. Sua classificacao contextual foi persistida; a futura integracao com o Redmine continua fora do escopo desta etapa.
