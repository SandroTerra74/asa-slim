# Writer: `save-session`

## Finalidade

Persistir o estado corrente da sessão no singleton `SESSION-CURRENT`. O writer
substitui o estado corrente; não cria histórico de sessões.

## Endpoint

```text
POST /api/writers/save-session
```

Exemplo:

```json
{
  "operation_id": "OP-SESSION-001",
  "requested_by": "operator-local",
  "payload": {
    "schema_version": "1.0.0",
    "timestamp": "2026-12-01T17:00:00Z",
    "estado": "ATIVO",
    "resumo": "Sessão persistida",
    "pendencias": ["Validar retomada"],
    "task_ativa": "20261201998",
    "snapshot": "session-20261201.md",
    "encoding": "UTF-8-no-BOM"
  }
}
```

## Comportamento

- exige task ativa existente;
- primeira execução: `200` e `COMMITTED`;
- repetição do mesmo `operation_id`: `REPLAY`;
- substitui somente `SESSION-CURRENT`;
- journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- não altera task, time-block ou projeções automaticamente.
