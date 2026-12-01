# Dry-run: `register-task`

## Finalidade

Validar a criação de uma task sem persistir dados. O dry-run resolve o contrato,
verifica colisão do identificador e retorna a task candidata.

## Endpoint

```text
POST /api/writers/register-task/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-TASK-001",
  "mode": "READ_ONLY_DRY_RUN",
  "requested_by": "operator-local",
  "payload": {
    "id": "20261201999",
    "projeto": "asa_core_slim",
    "descricao": "Task candidata",
    "status": "PLANEJADO",
    "origem": "dry-run"
  }
}
```

## Resultado esperado

```json
{
  "mode": "READ_ONLY_DRY_RUN",
  "writer": "register-task",
  "persisted": false,
  "would_create": true,
  "task": { "id": "20261201999" }
}
```

O dry-run não grava task, journal ou backup. ID já existente é rejeitado como
`TASK_ID_ALREADY_EXISTS`; o modo diferente de `READ_ONLY_DRY_RUN` é rejeitado.

## Critério para o próximo gate

Após aceite deste resultado, será implementado o writer persistente com
`operation_id`, journal, replay e rollback compatível com o contrato.
