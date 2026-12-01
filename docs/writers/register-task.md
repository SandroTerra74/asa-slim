# Writer: `register-task`

## Finalidade

Persistir uma task validada no Slim. O writer é distinto do dry-run: grava na
tabela `tasks`, registra journal e suporta replay idempotente.

## Endpoint

```text
POST /api/writers/register-task
```

Exemplo:

```json
{
  "operation_id": "OP-TASK-REGISTER-001",
  "requested_by": "operator-local",
  "payload": {
    "id": "20261201998",
    "projeto": "asa_core_slim",
    "descricao": "Task operacional",
    "status": "PLANEJADO"
  }
}
```

## Comportamento

- primeira execução: `201` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- ID já existente: `400` com `TASK_ID_ALREADY_EXISTS`;
- a task é validada pelo contrato `task-v1` antes da persistência;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- nenhuma regra de bloco temporal é executada.

O endpoint não altera apontamentos, blocos, sessão ou projeções. A integração
com esses objetos ocorrerá nos writers próprios.
