# Contrato da task v1

## Comando de criação

O contrato mínimo exige `id`, `projeto`, `descricao`, `status` e `origem`.
Campos legados podem ser nulos, mas não devem ser descartados:

```json
{
  "id": "20261201002",
  "id_origem": null,
  "reconciliacao_status": "NORMALIZADA",
  "projeto": "asa_core_slim",
  "descricao": "Teste do writer register",
  "status": "PLANEJADO",
  "fase": null,
  "gate": null,
  "inicio": "2026-12-01T15:30",
  "fim": null,
  "origem": "writer:convert-apontamento"
}
```

## Regras

- `id` é estável e único;
- `projeto` e `descricao` são obrigatórios;
- `status` pertence ao conjunto `PLANEJADO`, `EM_ANDAMENTO`, `PAUSADO`,
  `CONCLUIDO` ou `CANCELADO`;
- `reconciliacao_status` é `NORMALIZADA` ou `QUARENTENA`;
- registros sem projeto identificado não devem ser atribuídos por inferência;
- `time_blocks` são o registro de duração e não devem ser substituídos por
  `inicio`/`fim` da task;
- writers mutáveis futuros exigirão `operation_id`, journal e replay seguro.

## Limite deste contrato

Este documento formaliza o objeto e sua persistência. Ainda não autoriza os
writers de ciclo temporal (`pause`, `resume`, `close`) nem a promoção da base
Slim a fonte operacional. Esses comportamentos dependem dos contratos de
`time-block` e `session`.
