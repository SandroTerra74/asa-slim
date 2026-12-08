# Gate de fundação dos executores — G4-F00

**Data:** 08/12/2026
**Status:** READY_FOR_GATE
**Escopo:** foundation executor/journal/receipt/transaction

## Implementado

- `src/execution/executor-kernel.js`;
- contexto comum com `operation_id`, comando e solicitante;
- estados `RECEIVED`, `COMMITTED`, `FAILED` e `REPLAY`;
- preflight comum;
- journal de operação composta;
- replay idempotente;
- registro de falha;
- `withTransaction` no SQLite WASM;
- smoke isolado em `scripts/smoke-executor-kernel.js`.

## Validação executada

```text
npm run smoke:executor-kernel -> OK
npm run smoke                -> OK
node --check                 -> OK
```

Checks do smoke isolado:

- contexto válido;
- commit de operação composta;
- replay sem reexecução;
- falha propagada e registrada no journal.

## Limites conhecidos

- os writers existentes ainda não foram refatorados para usar o kernel;
- o callback transacional atual é síncrono;
- rollback de efeitos externos ao SQLite ainda depende de compensação;
- nenhum comando operacional novo foi promovido para uso real.

## Critério para aceite

O gate pode ser aceito como fundação quando houver concordância de que:

1. o kernel será a base dos próximos executores compostos;
2. writers unitários existentes poderão permanecer compatíveis durante a
   transição;
3. efeitos externos deverão declarar compensação ou ficar fora da transação;
4. a adoção será incremental, começando por `project:init`.
