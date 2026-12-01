# Contrato e dry-run: `pause-time-block`

## Finalidade

Simular a pausa de um bloco `EM_ANDAMENTO`. A pausa encerra o período corrente
com `fim`, muda o bloco para `PAUSADO` e calcula `duracao_horas`.

## Endpoint

```text
POST /api/writers/pause-time-block/dry-run
```

Exemplo:

```json
{
  "operation_id": "DRY-RUN-PAUSE-001",
  "block_id": "TT-20261201-001",
  "evento_em": "01/12/2026 14:30",
  "mode": "READ_ONLY_DRY_RUN",
  "observacao": "Pausa para intervalo"
}
```

## Regras

- o bloco deve existir;
- o status atual deve ser `EM_ANDAMENTO`;
- `evento_em` deve ser posterior ou igual ao início;
- o resultado candidato tem status `PAUSADO`;
- `fim` recebe `evento_em`;
- `duracao_horas` é calculada quando as datas são interpretáveis;
- `persisted` permanece `false`;
- task e session não são alteradas.

Após o aceite deste dry-run, será implementado o writer persistente de pausa.
