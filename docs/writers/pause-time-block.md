# Writer: `pause-time-block`

## Finalidade

Encerrar o período corrente de um bloco `EM_ANDAMENTO`, preservando-o como
`PAUSADO` para futura retomada.

## Endpoint

```text
POST /api/writers/pause-time-block
```

Exemplo:

```json
{
  "operation_id": "OP-PAUSE-TIME-BLOCK-001",
  "block_id": "TT-20261201-001",
  "evento_em": "01/12/2026 14:30",
  "observacao": "Pausa para intervalo",
  "requested_by": "operator-local"
}
```

## Comportamento

- exige bloco existente em `EM_ANDAMENTO`;
- grava `fim` com `evento_em`;
- muda o bloco para `PAUSADO`;
- calcula e persiste `duracao_horas`;
- primeira execução: `COMMITTED`;
- repetição do mesmo `operation_id`: `REPLAY`;
- task e session não são alteradas automaticamente.

A retomada será feita por writer próprio e deverá abrir novo bloco para o novo
período, preservando este bloco pausado.
