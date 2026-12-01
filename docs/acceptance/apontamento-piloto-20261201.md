# Aceite do piloto de apontamentos

**Data:** 01/12/2026  
**Task:** `20261201001`  
**Objeto:** `apontamento`  
**Estado do gate:** ACEITO pelo operador

## Evidências técnicas

- importação em modo somente leitura executada;
- 4 registros reconciliados sem ausências, excedentes ou duplicidades;
- 4 registros persistidos no SQLite do `asa-slim`;
- `id` canônico e `id_origem` preservados;
- replay executado sem duplicação;
- backup local criado antes da persistência;
- `asa-core` não foi alterado.

## Aceite visual

O operador confirmou a visualização dos 4 fixtures persistidos no SQLite Viewer.

## Limites do aceite

Este aceite valida o piloto e sua persistência local. Não autoriza:

- tornar o `asa-slim` fonte operacional;
- migrar automaticamente outros objetos;
- alterar ou apagar dados do `asa-core`;
- promover os writers para produção.

## Próxima etapa

Preparar a decisão sobre o próximo objeto migrável, mantendo a estratégia
incremental e reversível.
