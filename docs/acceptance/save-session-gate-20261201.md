# Gate do `save-session`

**Data:** 01/12/2026  
**Objeto:** `session`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run de sessão validados;
- singleton `SESSION-CURRENT` preservado;
- task ativa existente exigida;
- substituição do estado corrente validada;
- `COMMITTED` e `REPLAY` confirmados;
- task e time-block não alterados automaticamente;
- smoke test aprovado.

## Limites

Este gate cobre somente o salvamento controlado do estado corrente. Não cobre
ainda reconciliação de divergências, histórico de sessões ou fechamento de
governança.

## Próximo passo

Definir o contrato e o dry-run de `reconcile-session`, sem correção automática.
