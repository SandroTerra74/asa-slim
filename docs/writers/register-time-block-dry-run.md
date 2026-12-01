# Contrato e dry-run: `register-time-block`

## Finalidade

Simular a criação de um bloco temporal ligado a uma task existente. O dry-run
valida task, projeto, início, status e duração sem persistir dados.

## Endpoint

```text
POST /api/writers/register-time-block/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-TIME-BLOCK-001",
  "mode": "READ_ONLY_DRY_RUN",
  "payload": {
    "task_id": "20261201998",
    "projeto": "asa_core_slim",
    "inicio": "01/12/2026 14:00",
    "status": "EM_ANDAMENTO",
    "observacao": "Bloco candidato"
  }
}
```

Quando o `id` não é informado, o dry-run propõe um identificador `TT-*` sem
reservá-lo nem gravá-lo.

## Limites

- `task_id` deve existir;
- projeto da task e do bloco devem coincidir;
- `inicio` é obrigatório;
- nenhum bloco é persistido;
- status da task e `session` não são alterados;
- regras de pausa, retomada e encerramento serão contratos separados.

Após o aceite deste dry-run, será implementado o writer persistente de registro
de bloco.
