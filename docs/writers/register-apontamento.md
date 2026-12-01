# Writer: `register-apontamento`

## Finalidade

Criar um apontamento no `asa-slim` com operação identificada, journal e
idempotência. O writer não converte apontamentos em tasks e não abre blocos de
tempo.

## Endpoint

```text
POST /api/writers/register-apontamento
```

Payload mínimo:

```json
{
  "operation_id": "OP-EXEMPLO-001",
  "requested_by": "operator-local",
  "payload": {
    "projeto": "core_governance",
    "titulo": "Título do apontamento",
    "conteudo": "Detalhamento do apontamento",
    "prioridade": "P1"
  }
}
```

## Comportamento

- primeira execução: `201` e `status: COMMITTED`;
- repetição do mesmo `operation_id`: `200` e `status: REPLAY`;
- o journal registra `RECEIVED`, `COMMITTED` ou `FAILED`;
- a operação é identificada pelo `operation_id`, não pelo título;
- a fonte persistida é a tabela `apontamentos`;
- não há criação automática de task ou bloco temporal.

O endpoint legado `POST /api/apontamentos` permanece disponível por
compatibilidade, mas não substitui o writer controlado.

## Aceite técnico inicial

Fixture executada pelo backend:

- `operation_id`: `TEST-REGISTER-001`;
- primeira execução: `COMMITTED`;
- apontamento criado: `NOTE-20261201-001`;
- segunda execução: `REPLAY`;
- nenhum duplicado criado.

Aceite visual posterior:

- formulário `/apontamentos` validado;
- resposta `COMMITTED` recebida pelo navegador;
- registro criado: `NOTE-20261201-002`;
- origem confirmada como `writer:register-apontamento`.
