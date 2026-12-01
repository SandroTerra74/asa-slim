# Contrato e dry-run: `resume-time-block`

## Finalidade

Simular a retomada de um bloco pausado abrindo um novo período temporal. O
bloco anterior permanece preservado como `PAUSADO`.

## Endpoint

```text
POST /api/writers/resume-time-block/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-RESUME-001",
  "block_id": "TT-20261201-001",
  "inicio": "01/12/2026 15:00",
  "mode": "READ_ONLY_DRY_RUN",
  "observacao": "Retomada após intervalo"
}
```

## Regras

- o bloco de origem deve existir e estar `PAUSADO`;
- o bloco de origem deve possuir `fim`;
- a task vinculada deve existir e manter o mesmo projeto;
- o novo bloco recebe ID `TT-*`, status `EM_ANDAMENTO`, task e projeto da
  origem;
- o bloco pausado não é alterado;
- `persisted` permanece `false`;
- task e session não são alteradas.

Após o aceite deste dry-run, será implementado o writer persistente de retomada.
