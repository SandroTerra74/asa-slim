# Writer: `convert-apontamento`

## Finalidade

Converter explicitamente um apontamento em task. A conversão cria uma task
`PLANEJADO` quando nenhuma task é informada, vincula o apontamento à task e
altera seu status para `CONVERTIDA_EM_TASK`.

## Endpoint

```text
POST /api/writers/convert-apontamento
```

Exemplo:

```json
{
  "operation_id": "OP-CONVERT-EXEMPLO-001",
  "note_id": "NOTE-20261201-002",
  "inicio": "2026-12-01T19:45",
  "confirm": true,
  "requested_by": "operator-local"
}
```

`inicio` é a data/hora inicial da task. A confirmação explícita (`confirm:
true`) é obrigatória. Uma `task_id` existente também pode ser informada; nesse
caso, ela deve existir e pertencer ao mesmo projeto do apontamento.

## Comportamento

- primeira execução válida: `200` e `status: COMMITTED`;
- task criada: status `PLANEJADO`, origem `writer:convert-apontamento`;
- apontamento atualizado: status `CONVERTIDA_EM_TASK`, `task_id`, `task_ids` e
  `convertida_em` preenchidos;
- nenhum bloco de tempo é criado automaticamente;
- apontamento arquivado ou já convertido não pode ser convertido novamente;
- repetição do mesmo `operation_id`: `REPLAY`;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`.

## Validação visual

O formulário está disponível em `/apontamentos/converter`. Ele exige a data/hora
inicial e uma caixa de confirmação explícita, sem utilizar alertas do navegador.
