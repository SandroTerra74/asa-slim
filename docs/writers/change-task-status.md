# Writer: `change-task-status`

## Finalidade

Aplicar uma transição explícita de status da task, respeitando a matriz do
contrato. O writer não abre, pausa ou encerra blocos temporais.

## Endpoint

```text
POST /api/writers/change-task-status
```

Exemplo:

```json
{
  "operation_id": "OP-STATUS-001",
  "task_id": "20261201998",
  "status": "EM_ANDAMENTO",
  "observacao": "Início operacional",
  "requested_by": "operator-local"
}
```

## Comportamento

- primeira execução: `200` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- transição para `EM_ANDAMENTO` exige ao menos um `time_block` da mesma task em
  `EM_ANDAMENTO`;
- ausência ou falha na conferência do bloco impede a alteração, com
  `TASK_ACTIVE_BLOCK_REQUIRED`;
- transição inválida: `400` com `TASK_STATUS_TRANSITION_INVALID`;
- mesmo status: `400` com `TASK_STATUS_UNCHANGED`;
- task inexistente: `400` com `TASK_NOT_FOUND`;
- journal registra `RECEIVED`, `COMMITTED` ou `FAILED`.

As operações de `time-block` e `session` permanecem independentes e serão
integradas em etapa própria.

Essa pré-condição impede que drift entre task e tempo seja criado pela própria
operação de mudança de status.
