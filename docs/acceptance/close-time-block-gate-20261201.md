# Gate do `close-time-block`

**Data:** 01/12/2026  
**Objeto:** `time-block`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run de encerramento validados;
- bloco `EM_ANDAMENTO` concluído com `fim` e duração;
- status `CONCLUIDO` persistido;
- `COMMITTED` e `REPLAY` confirmados;
- bloco `PAUSADO` protegido contra encerramento indevido;
- task e session preservadas;
- smoke test aprovado.

## Limites

Este gate cobre o encerramento normal de um período. Suspensão é uma situação
distinta e será tratada por contrato próprio.

## Próximo passo

Definir o contrato e o dry-run de `suspend-time-block`.
