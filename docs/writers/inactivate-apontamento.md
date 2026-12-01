# Writer: `inactivate-apontamento`

## Finalidade

Arquivar um apontamento existente por `note_id`, preservando o registro e seu
conteúdo. A operação exige um motivo, é identificada por `operation_id` e é
idempotente.

O writer não apaga fisicamente o apontamento, não cria task, não abre bloco e
não altera projeto, origem ou identidade.

## Endpoint

```text
POST /api/writers/inactivate-apontamento
```

Exemplo:

```json
{
  "operation_id": "OP-INACTIVATE-EXEMPLO-001",
  "note_id": "NOTE-20261201-002",
  "requested_by": "operator-local",
  "motivo": "Registro de teste encerrado"
}
```

## Comportamento

- primeira execução válida: `200` e `status: COMMITTED`;
- o status passa para `ARQUIVADA`;
- o motivo é preservado em `observacao`;
- `inativado_em` e `atualizado_em` recebem o instante da operação;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- apontamento inexistente: `400` com `APONTAMENTO_NOT_FOUND`;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`.

## Validação visual

O formulário está disponível em `/apontamentos/inativar`. A confirmação é
inline e não utiliza `window.alert` ou `window.prompt`.
