# Gate técnico — piloto de reconciliação da task `20261218001`

**Data:** 18/12/2026  
**Projeto:** `asa_core_slim`  
**Task:** `20261218001`  
**Ticket:** `TICKET-20261218-002`  
**Estado do gate:** ACEITO e ENCERRADO pelo operador — técnico e visual

## Escopo

Importação controlada de uma única task pertencente ao escopo `asa_core_slim`,
sem escrita no `asa-core` e sem importação geral do domínio.

## Resultado técnico

- task `20261218001` persistida no SQLite do Slim;
- task presente após a reconciliação pós-importação;
- nenhum duplicado criado;
- backup criado antes da persistência;
- journal reconciliado com status `COMMITTED_RECONCILED`;
- replay posterior confirmado sem nova escrita;
- `writable_records: 0` no dry-run pós-importação;
- nenhuma fonte canônica do `asa-core` alterada.

## Ocorrência registrada

Na primeira tentativa, o registro primário da task foi persistido antes da
conclusão do journal. O recibo inicial não foi produzido. A situação foi
reconciliada sem repetir a importação: o journal foi registrado como
`COMMITTED_RECONCILED` e o replay subsequente retornou `REPLAY`.

Essa ocorrência confirmou a necessidade de o writer declarar explicitamente
`PARTIAL_COMMIT` quando o commit primário for concluído e o journal falhar.

## Evidências

- `data/asa-slim.sqlite`;
- `data/backups/persist-task-pilot-20261218-001.sqlite`;
- journal `persist-task-pilot-20261218-001`;
- script `scripts/persist-task-pilot.js`;
- script `scripts/dry-run-task-reconciliation.js`;
- reconciliação pós-importação em modo `READ_ONLY_DRY_RUN`.

## Limites

Este aceite cobre somente o piloto técnico de persistência da task. Não cobre
aceite visual do painel, promoção do Slim como fonte operacional ou importação
das demais divergências.

## Aceite visual

Confirmado pelo operador em 18/12/2026 no Kanban do Slim:

- filtro de projeto `asa_core_slim` aplicado;
- três tasks encontradas;
- `20261218001` exibida uma única vez;
- status `EM_ANDAMENTO` e descrição conferidos;
- painel permaneceu read-only.

O limite desta seção prevalece sobre a redação anterior: o aceite visual do
piloto foi realizado. Permanecem fora do gate a promoção do Slim como fonte
operacional e a importação das demais divergências.

## Reconciliação das divergências

Aceite confirmado pelo operador em 18/12/2026 para a preservação das nove
divergências classificadas. O dry-run com o registro de decisões retornou:

- `field_mismatch: 0`;
- `field_mismatch_accepted: 9`;
- `writable_records: 0`;
- nenhuma correção automática ou exclusão.

As decisões detalhadas estão em
`docs/acceptance/task-reconciliation-decisions-20261218.json`.
