# Writer: `update-task`

## Finalidade

Atualizar uma task existente preservando sua identidade, projeto, origem e
`id_origem`. O writer aplica apenas os campos editáveis do contrato `task-v1`.

## Endpoint

```text
POST /api/writers/update-task
```

Exemplo:

```json
{
  "operation_id": "OP-TASK-UPDATE-001",
  "task_id": "20261201998",
  "requested_by": "operator-local",
  "payload": {
    "descricao": "Descrição revisada",
    "fase": "F1"
  }
}
```

## Comportamento

- primeira execução: `200` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- task inexistente: `400` com `TASK_NOT_FOUND`;
- campos protegidos ou desconhecidos são rejeitados;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- nenhuma regra de bloco temporal é executada.

O writer não altera apontamentos, blocos, session ou projeções.
