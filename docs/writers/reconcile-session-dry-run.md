# Contrato e dry-run: `reconcile-session`

## Finalidade

Diagnosticar divergências entre `SESSION-CURRENT`, task ativa e blocos ativos.
O dry-run não corrige nenhuma fonte.

## Endpoint

```text
POST /api/writers/reconcile-session/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-RECONCILE-SESSION-001",
  "mode": "READ_ONLY_DRY_RUN",
  "requested_by": "operator-local"
}
```

## Resultado

- `RECONCILED`: nenhuma divergência encontrada;
- `REQUIRES_REVIEW`: uma ou mais divergências detectadas;
- `checks`: verificações executadas;
- `issues`: códigos das divergências;
- `persisted`: sempre `false` no dry-run.

Diagnósticos previstos incluem task ativa ausente, task ativa sem bloco,
blocos apontando para outra task e status da task incompatível com sessão ativa.

## Limites

O resultado também inclui `policy`. A política é conservadora: qualquer
divergência produz `decision: BLOCKED` e `auto_correction: false`. O dry-run
não reassocia blocos, cria tasks, altera status ou escolhe uma fonte vencedora.

As ações requeridas são classificadas assim:

| Código | Ação |
|---|---|
| `SESSION_NOT_FOUND` | restaurar ou reconciliar a fonte da sessão |
| `ACTIVE_TASK_NOT_FOUND` | reconciliar a fonte da task |
| `SESSION_ACTIVE_TASK_WITHOUT_ACTIVE_BLOCK` | abrir ou encerrar explicitamente o contexto temporal |
| `ACTIVE_BLOCK_TASK_MISMATCH` | revisar os blocos ativos |
| `SESSION_TASK_STATUS_MISMATCH` | usar explicitamente o writer de status da task |

O contrato não escolhe uma fonte vencedora, não altera session, task ou bloco e
não cria journal de correção. A remediação exigirá decisão explícita posterior.
