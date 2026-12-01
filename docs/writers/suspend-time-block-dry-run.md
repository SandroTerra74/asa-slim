# Contrato e dry-run: `suspend-time-block`

## Finalidade

Simular o encerramento excepcional de um bloco `EM_ANDAMENTO`. O período recebe
`fim`, passa a `SUSPENSO` e preserva a duração e o motivo da suspensão.

## Endpoint

```text
POST /api/writers/suspend-time-block/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-SUSPEND-001",
  "block_id": "TT-20261201-003",
  "evento_em": "01/12/2026 16:45",
  "motivo": "Interrupção excepcional",
  "mode": "READ_ONLY_DRY_RUN"
}
```

## Regras

- o bloco deve existir e estar `EM_ANDAMENTO`;
- `evento_em` deve permitir o cálculo da duração;
- `motivo` é obrigatório;
- o resultado candidato recebe status `SUSPENSO`;
- task e session não são alteradas;
- `persisted` permanece `false`.

Suspensão é diferente de `PAUSADO` e `CONCLUIDO`: representa interrupção
excepcional e não deve ser usada para o intervalo normal de trabalho.

Após o aceite, será implementado o writer persistente de suspensão.
