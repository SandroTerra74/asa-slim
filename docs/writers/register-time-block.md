# Writer: `register-time-block`

## Finalidade

Persistir um bloco temporal ligado a uma task existente. O writer não altera o
status da task e não atualiza a session automaticamente.

## Endpoint

```text
POST /api/writers/register-time-block
```

Exemplo:

```json
{
  "operation_id": "OP-TIME-BLOCK-001",
  "requested_by": "operator-local",
  "payload": {
    "task_id": "20261201998",
    "projeto": "asa_core_slim",
    "inicio": "01/12/2026 14:00",
    "status": "EM_ANDAMENTO",
    "observacao": "Bloco operacional"
  }
}
```

## Comportamento

- primeira execução: `201` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- task inexistente ou projeto incompatível é rejeitado;
- ID ausente recebe identificador `TT-YYYYMMDD-NNN`;
- ID duplicado é rejeitado;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- nenhuma alteração automática ocorre em task, session ou projeções.

Pausa, retomada e encerramento serão writers distintos do registro inicial.
