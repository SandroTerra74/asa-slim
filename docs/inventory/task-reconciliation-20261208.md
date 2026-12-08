# Inventário de reconciliação de tasks

**Data:** 08/12/2026  
**Modo:** somente leitura  
**Relatório detalhado:** `reports/task-reconciliation-inventory-20261208.json`

## Resultado

| Medida | Quantidade |
|---|---:|
| Tasks na fonte `asa-core` | 165 |
| Tasks no SQLite | 272 |
| IDs compartilhados | 164 |
| Somente na fonte | 1 |
| Somente no SQLite | 108 |
| IDs duplicados na fonte | 0 |
| IDs compartilhados com divergência de campo | 8 |

## Achados

- A única task somente na fonte é `20261202001`, que precisa ser incluída em uma futura importação controlada.
- As 108 tasks somente no SQLite não devem ser descartadas: precisam ser classificadas como legado, fixture, importação anterior ou registro sem correspondente atual.
- Oito IDs compartilhados possuem divergências; seis apresentam projeto nulo na fonte e `QUARENTENA` no SQLite.
- A task `20261110001` possui divergência no campo `fim`; o valor da fonte não deve ser sobrescrito sem decisão.
- Não há duplicidade de IDs dentro da fonte atual.

## Decisão operacional

Este inventário não autoriza sobrescrita, exclusão ou correção automática. O próximo dry-run deve classificar os 108 registros somente do SQLite e os 8 mismatches por origem e tratamento, preservando todos até o gate de reconciliação.
