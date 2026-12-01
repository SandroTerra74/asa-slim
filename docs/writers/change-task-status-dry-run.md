# Contrato e dry-run: `change-task-status`

## Finalidade

Simular mudança explícita de status de uma task sem executar operações de
tempo. O resultado informa `before` e `after` e não persiste dados.

## Transições permitidas

```text
PLANEJADO ───────→ EM_ANDAMENTO ─────→ PAUSADO ─────→ EM_ANDAMENTO
     │                    │               │
     └→ CANCELADO         ├→ CONCLUIDO    └→ CANCELADO
                          └→ CANCELADO
```

`CONCLUIDO` e `CANCELADO` são estados terminais. Uma mudança para o mesmo
status é rejeitada.

## Endpoint

```text
POST /api/writers/change-task-status/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-STATUS-001",
  "task_id": "20261201998",
  "status": "EM_ANDAMENTO",
  "mode": "READ_ONLY_DRY_RUN",
  "observacao": "Início operacional"
}
```

## Limites

O contrato não abre, pausa ou encerra `time_block`, não altera `session` e não
publica projeções. Essas responsabilidades permanecem nos writers de tempo e
sessão.

Após o aceite deste dry-run, será implementado o writer persistente com journal
e replay idempotente.

Antes de aceitar `EM_ANDAMENTO`, o dry-run exige um bloco da mesma task em
`EM_ANDAMENTO`. Sem essa evidência, retorna `TASK_ACTIVE_BLOCK_REQUIRED`.
