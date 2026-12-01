# Gate do `pause-time-block`

**Data:** 01/12/2026  
**Objeto:** `time-block`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run de pausa validados;
- bloco `EM_ANDAMENTO` encerrado em `PAUSADO`;
- `fim` e `duracao_horas` persistidos;
- `COMMITTED` e `REPLAY` confirmados;
- task e session preservadas;
- smoke test aprovado.

## Limites

Este gate cobre somente a pausa do período corrente. A retomada deverá abrir
um novo bloco, preservando o bloco pausado; encerramento e suspensão terão
contratos próprios.

## Próximo passo

Definir o contrato e o dry-run de `resume-time-block`.
