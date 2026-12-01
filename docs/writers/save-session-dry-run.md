# Contrato e dry-run: `save-session`

## Finalidade

Simular a gravação do estado corrente de sessão. A entidade é um singleton,
`SESSION-CURRENT`; uma gravação futura substituirá o estado corrente, não criará
histórico de sessões.

## Endpoint

```text
POST /api/writers/save-session/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-SESSION-001",
  "mode": "READ_ONLY_DRY_RUN",
  "payload": {
    "schema_version": "1.0.0",
    "timestamp": "2026-12-01T17:00:00Z",
    "estado": "ATIVO",
    "resumo": "Sessão candidata",
    "pendencias": ["Validar retomada"],
    "task_ativa": "20261201998",
    "snapshot": "session-20261201.md",
    "encoding": "UTF-8-no-BOM"
  }
}
```

## Regras

- `SESSION-CURRENT` é o único ID persistido;
- `task_ativa` deve existir;
- `pendencias` é uma lista de textos;
- o resultado indica `would_create` ou `would_replace_current`;
- `persisted` permanece `false`;
- task, time-block e projeções não são alterados.

Após o aceite, será implementado o writer persistente de salvamento da sessão,
com journal e replay.
