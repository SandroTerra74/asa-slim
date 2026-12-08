# Dry-run de reconciliação de tasks

**Data:** 08/12/2026  
**Modo:** `READ_ONLY_DRY_RUN`  
**Relatório:** `reports/task-reconciliation-dry-run-20261208.json`

## Resultado

| Classificação | Quantidade | Tratamento proposto |
|---|---:|---|
| `SOURCE_ONLY` | 1 | Importar após aprovação |
| `TARGET_ONLY_LEGACY` | 108 | Preservar até decisão de proveniência |
| `FIELD_MISMATCH` | 8 | Preservar ambos os valores |
| Registros graváveis | 0 | Nenhuma escrita nesta etapa |

A task somente na fonte é `20261202001`. Os 108 registros somente no SQLite não foram excluídos nem considerados automaticamente inválidos. As 8 divergências não foram corrigidas.

## Regra do dry-run

Nenhum registro será apagado, sobrescrito ou importado automaticamente. A fonte operacional continua sendo o `asa-core` até que a reconciliação de tasks tenha decisão e aceite próprios.

## Próximo gate

Decidir o tratamento dos 108 registros legados e dos 8 mismatches. Depois, executar um piloto controlado para a task `20261202001`, mantendo a reclassificação dos projetos independente dessa migração.
