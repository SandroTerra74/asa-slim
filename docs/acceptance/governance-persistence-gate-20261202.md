# Gate de persistência do domínio `core_governance`

**Gate:** `GOVERNANCE_PERSISTENCE`  
**Data:** 02/12/2026  
**Estado:** ACEITO pelo operador

## Evidência validada

O SQLite Forge exibiu as quatro tabelas persistidas com as contagens do
contrato:

- `governance_dependencies`: 1;
- `governance_traceability_items`: 15;
- `governance_traceability_actions`: 9;
- `governance_wave_bindings`: 4.

## Salvaguardas confirmadas

- operação original: `COMMITTED`;
- segunda execução: `REPLAY`, sem duplicação;
- journal com estado `COMMITTED`;
- backup criado antes da persistência;
- `asa-core` não foi alterado;
- listas variáveis preservadas como JSON UTF-8 e payload original mantido.

## Limites

O aceite cobre a persistência local controlada do snapshot aprovado. Não
autoriza promoção do `asa-slim` a fonte canônica nem edição operacional do
domínio de Governança.
