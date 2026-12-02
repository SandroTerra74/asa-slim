# Gate visual da consulta de Governança

**Gate:** `GOVERNANCE_QUERY_UI`  
**Data:** 02/12/2026  
**Estado:** ACEITO pelo operador

## Escopo

Foi validada visualmente a consulta read-only do domínio `core_governance` em
`/governance`, alimentada pelo endpoint `GET /api/governance`.

## Resultado aceito

- dependências, rastreabilidade e waves carregadas;
- conteúdo textual exibido corretamente em UTF-8, sem mojibake;
- snapshot regenerado com `repaired_mojibake_strings: 68`;
- fonte `asa-core` preservada sem escrita;
- consulta permanece derivada e não altera objetos de origem.

## Limites

Este gate aprova somente a consulta visual e a apresentação do snapshot. Não
autoriza promoção do `asa-slim` a fonte canônica, edição do domínio ou
persistência operacional de governança.
