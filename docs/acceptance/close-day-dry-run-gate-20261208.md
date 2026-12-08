# Gate F3 inicial — dry-run do `governance:close_day` — 08/12/2026

## Resultado

Foi criado um dry-run que explicita a composição esperada do fechamento diário sem persistir nenhuma alteração.

O plano produzido contempla:

- blocos `EM_ANDAMENTO` para `PAUSADO`;
- tasks envolvidas para `PAUSADO`;
- sessão para `PAUSA_CONSOLIDADA`;
- limpeza planejada de `task_ativa`;
- registro planejado no journal.

## Proteções

- exige sessão corrente;
- exige que cada bloco aberto tenha task existente;
- não altera bloco, task, sessão ou journal;
- retorna `READY` somente quando o plano pode ser formado sem divergências básicas;
- retorna `REQUIRES_REVIEW` diante de sessão ausente ou task de bloco inexistente.

## Limites antes do writer persistente

Este gate não implementa ainda a execução do fechamento. Permanecem necessários:

1. migração de `sessions.task_ativa` para aceitar `NULL` quando `estado = PAUSA_CONSOLIDADA`;
2. definição do writer de transição do projeto para `PAUSADO`;
3. definição de data/hora efetiva por bloco, inclusive blocos de dias anteriores;
4. recibo e replay do fechamento composto;
5. política de falha parcial e sincronização federada.

## Verificação

```text
npm run smoke:close-day  OK (4 cenários: bloco, sem bloco, sessão ausente, múltiplos blocos)
npm run smoke:session-contract  OK
npm run smoke  OK
```
