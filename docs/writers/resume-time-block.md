# Writer: `resume-time-block`

## Finalidade

Retomar um período de trabalho criando um novo bloco `EM_ANDAMENTO` a partir de
um bloco `PAUSADO`. O bloco anterior permanece fechado e preservado.

## Endpoint

```text
POST /api/writers/resume-time-block
```

Exemplo:

```json
{
  "operation_id": "OP-RESUME-TIME-BLOCK-001",
  "block_id": "TT-20261201-001",
  "inicio": "01/12/2026 15:00",
  "observacao": "Retomada após intervalo",
  "requested_by": "operator-local"
}
```

## Comportamento

- exige bloco de origem em `PAUSADO` e com `fim`;
- cria novo bloco `TT-*` com o mesmo task e projeto;
- mantém o bloco anterior intacto;
- primeira execução: `201` e `COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `REPLAY`;
- task e session não são alteradas automaticamente.

O novo bloco será pausado ou encerrado por writers próprios, preservando a
segmentação dos períodos de trabalho.
