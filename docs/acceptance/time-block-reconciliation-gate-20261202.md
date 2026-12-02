# Gate de reconciliação dos `time-blocks`

**Gate:** `TIME_BLOCK_RECONCILIATION`  
**Data:** 02/12/2026  
**Estado:** ACEITO pelo operador

## Resultado

- 476 blocos analisados;
- 272 tasks relacionadas;
- 1 bloco `EM_ANDAMENTO`;
- 0 findings;
- vínculos task/projeto consistentes;
- estados, encerramentos e durações consistentes;
- nenhum task com múltiplos blocos ativos.

## IDs de origem reutilizados

Os IDs `TT-20260805-003` e `TT-20260701-003` aparecem em registros com
intervalos distintos. Os registros foram mantidos separados, com IDs Slim
normalizados, sem mesclagem ou correção automática.

## Política aceita

- reconciliação somente leitura;
- task inexistente ou projeto divergente seria erro;
- bloco ativo exige intervalo aberto;
- bloco encerrado sem fim seria alerta;
- reutilização de origem com intervalo distinto é observação auditável.
