# Gate do `resume-time-block`

**Data:** 01/12/2026  
**Objeto:** `time-block`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run de retomada validados;
- origem `PAUSADO` exigida;
- bloco pausado preservado;
- novo bloco `EM_ANDAMENTO` criado com novo ID;
- task e projeto herdados;
- `COMMITTED` e `REPLAY` confirmados;
- smoke test aprovado.

## Limites

Este gate não encerra o novo bloco nem altera task ou session. Encerramento e
suspensão serão operações distintas.

## Próximo passo

Definir o contrato e o dry-run de `close-time-block`, que concluirá um período
de trabalho sem apagar seu histórico.
