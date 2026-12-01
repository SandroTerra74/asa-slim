# Contrato e dry-run: `close-time-block`

## Finalidade

Simular o encerramento definitivo de um bloco `EM_ANDAMENTO`. O período recebe
`fim`, passa a `CONCLUIDO` e mantém sua duração calculada.

## Endpoint

```text
POST /api/writers/close-time-block/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-CLOSE-001",
  "block_id": "TT-20261201-002",
  "evento_em": "01/12/2026 15:30",
  "mode": "READ_ONLY_DRY_RUN",
  "observacao": "Fim do período"
}
```

## Regras

- o bloco deve existir e estar `EM_ANDAMENTO`;
- `evento_em` deve permitir o cálculo da duração;
- o resultado candidato recebe status `CONCLUIDO`;
- `fim` recebe o evento final;
- task e session não são alteradas;
- `persisted` permanece `false`.

Blocos `PAUSADO` já representam períodos encerrados e não são concluídos por
este contrato.

Após o aceite, será implementado o writer persistente de encerramento.
