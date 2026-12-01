# Writer: `suspend-time-block`

## Finalidade

Encerrar excepcionalmente um bloco `EM_ANDAMENTO`, preservando-o como
`SUSPENSO` com motivo explícito.

## Endpoint

```text
POST /api/writers/suspend-time-block
```

Exemplo:

```json
{
  "operation_id": "OP-SUSPEND-TIME-BLOCK-001",
  "block_id": "TT-20261201-003",
  "evento_em": "01/12/2026 16:45",
  "motivo": "Interrupção excepcional",
  "requested_by": "operator-local"
}
```

## Comportamento

- exige bloco `EM_ANDAMENTO`;
- exige motivo;
- grava `fim`, `duracao_horas` e `observacao`;
- muda o status para `SUSPENSO`;
- primeira execução: `COMMITTED`;
- repetição do mesmo `operation_id`: `REPLAY`;
- task e session não são alteradas automaticamente.

Suspensão não equivale a pausa normal e não cria novo bloco.
