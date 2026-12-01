# Gate do `register-time-block`

**Data:** 01/12/2026  
**Objeto:** `time-block`  
**Estado do gate:** ACEITO pelo operador

## Escopo aceito

- contrato e dry-run de registro validados;
- task existente e projeto compatível exigidos;
- ID `TT-*` gerado quando ausente;
- bloco persistido com `COMMITTED`;
- replay idempotente com `REPLAY`;
- task não alterada automaticamente;
- session não alterada automaticamente;
- smoke test aprovado.

## Limites

Este gate cobre somente o registro inicial de um bloco. Pausa, retomada,
encerramento, duração e regras de session serão tratados por contratos próprios.

## Próximo passo

Definir o contrato e o dry-run de `pause-time-block`.
