# Gate dos writers de apontamento

**Data:** 01/12/2026  
**Objeto:** `apontamento`  
**Estado do gate:** ACEITO pelo operador

## Writers aceitos

- `register-apontamento`: cria apontamento com `operation_id` e replay seguro;
- `update-apontamento`: edita campos permitidos sem alterar a identidade do
  apontamento;
- `inactivate-apontamento`: preserva o registro e o move para `ARQUIVADA`, com
  motivo e timestamps;
- `convert-apontamento`: converte explicitamente em task `PLANEJADO`, registra
  o vínculo e não cria bloco de tempo automaticamente.

## Evidências

- smoke test integrado dos quatro writers aprovado;
- idempotência validada com `COMMITTED` e `REPLAY`;
- contratos e schemas versionados;
- journal operacional persistido em `operation_journal`;
- formulários visuais testados sem dependência de `window.alert` ou
  `window.prompt`;
- conversão visual validada pelo operador com task criada e vínculo persistido;
- nenhum dado do `asa-core` foi alterado durante o gate.

## Limites do aceite

Este gate valida o comportamento isolado dos writers de apontamento. A
integração com os demais objetos será feita posteriormente, conforme forem
migrados:

- `task` e seus estados operacionais;
- `time_block` e abertura/pausa/retomada;
- `session` e salvaguardas de retomada;
- projeções e relatórios derivados;
- regras de governança e promoção.

O aceite não torna o `asa-slim` fonte operacional definitiva e não autoriza
alterações automáticas nos dados do `asa-core`.

## Próximo passo

Selecionar o próximo objeto migrável e definir seu contrato, mantendo os
writers de apontamento estáveis como primeiro ponto de integração.
