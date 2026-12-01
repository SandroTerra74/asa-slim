# Writer: `close-time-block`

## Finalidade

Encerrar definitivamente um bloco `EM_ANDAMENTO`, preservando o período como
`CONCLUIDO`.

## Endpoint

```text
POST /api/writers/close-time-block
```

Exemplo:

```json
{
  "operation_id": "OP-CLOSE-TIME-BLOCK-001",
  "block_id": "TT-20261201-002",
  "evento_em": "01/12/2026 15:30",
  "observacao": "Fim do período",
  "requested_by": "operator-local"
}
```

## Comportamento

- exige bloco `EM_ANDAMENTO`;
- grava `fim` e `duracao_horas`;
- muda o status para `CONCLUIDO`;
- primeira execução: `COMMITTED`;
- repetição do mesmo `operation_id`: `REPLAY`;
- bloco `PAUSADO` não é encerrado por este writer;
- task e session não são alteradas automaticamente.
