# Writer: `update-apontamento`

## Finalidade

Atualizar um apontamento existente por `note_id`, preservando sua identidade,
origem, projeto, status e data de criação. A operação é identificada por
`operation_id`, registrada no journal e idempotente.

O writer não converte, arquiva/inativa, cria task ou abre bloco temporal.

## Endpoint

```text
POST /api/writers/update-apontamento
```

Exemplo:

```json
{
  "operation_id": "OP-UPDATE-EXEMPLO-001",
  "note_id": "NOTE-20261201-002",
  "requested_by": "operator-local",
  "payload": {
    "titulo": "Título revisado",
    "conteudo": "Detalhamento revisado",
    "prioridade": "P2",
    "observacao": "Revisado no painel"
  }
}
```

Campos atualizáveis: `titulo`, `conteudo` (ou `detalhes`), `prioridade`,
`data_fim`, `task_id`, `task_ids` e `observacao`. O payload deve conter pelo
menos um desses campos.

## Comportamento

- primeira execução válida: `200` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`, sem nova escrita;
- apontamento inexistente: `400` com `APONTAMENTO_NOT_FOUND`;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- o identificador do apontamento (`note_id`) não é alterado.

## Validação visual

O formulário interno está disponível em `/apontamentos/editar`. Ele carrega os
apontamentos existentes, permite selecionar um registro, editar apenas os
campos do contrato e exibe o resultado inline, sem `window.alert` ou
`window.prompt`.
