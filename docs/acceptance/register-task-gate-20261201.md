# Gate do `register-task`

**Data:** 01/12/2026  
**Objeto:** `task`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato `task-v1` validado;
- dry-run executado sem persistência;
- endpoint `POST /api/writers/register-task` validado;
- primeira execução com `COMMITTED`;
- repetição com `REPLAY`;
- colisão de ID protegida;
- journal operacional persistido;
- smoke test aprovado.

## Limites

Este gate cobre somente a criação idempotente de tasks. Não cobre ainda:

- edição de task;
- mudança de status;
- abertura, pausa, retomada ou encerramento de bloco temporal;
- atualização de session;
- promoção operacional do Slim.

## Próximo passo

Definir e testar o contrato de `update-task`, preservando identidade e
metadados de governança.
