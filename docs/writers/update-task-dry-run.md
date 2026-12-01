# Dry-run: `update-task`

## Finalidade

Simular a edição de uma task existente sem persistir dados. O resultado expõe
o estado `before` e a task candidata `after`.

## Endpoint

```text
POST /api/writers/update-task/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-TASK-UPDATE-001",
  "task_id": "20261201998",
  "mode": "READ_ONLY_DRY_RUN",
  "payload": {
    "descricao": "Descrição revisada",
    "fase": "F1"
  }
}
```

## Regras

- `id`, `id_origem`, `projeto` e `origem` são protegidos;
- campos editáveis são validados pelo contrato `task-v1`;
- task inexistente é rejeitada;
- `persisted` permanece `false`;
- nenhum journal, task ou projeção é alterado.

## Critério para o próximo gate

Após aceite deste dry-run, será implementado o writer persistente de
`update-task` com journal, replay e preservação da identidade.
