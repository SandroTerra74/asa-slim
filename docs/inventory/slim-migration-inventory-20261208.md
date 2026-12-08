# Inventário geral da migração do ASA Core Slim

**Data:** 08/12/2026  
**Escopo:** migração federada do `asa-core` para o `asa-slim`  
**Regra:** preservar fontes, comparar identificadores e não corrigir divergências por inferência

## Resumo executivo

O domínio de projetos/status já possui migração operacional e aceite visual. A próxima frente é reconciliar os demais objetos antes de tratá-los como fonte operacional do Slim.

## Inventário por domínio

| Domínio | Fonte observada | SQLite observado | Situação | Próxima ação |
|---|---:|---:|---|---|
| Projetos/catálogo | 40 IDs canônicos | 43 linhas, sendo 40 canônicas + 3 aliases históricos | Migrado e aceite visual | Manter quarentena e aliases; não duplicar |
| Status de projeto | 40 estados | 40 estados | Migrado; `WAITING_REVIEW` | Reclassificação futura, sem bloquear migração |
| Histórico de status | eventos de migração/revisão | 1 evento para `asa_core_slim` no recorte atual | Estrutura criada | Ampliar conforme decisões futuras |
| Tasks | 165 tasks em tasklists de projetos | 272 tasks | Divergência relevante | Inventário de IDs, origem e duplicidades |
| Blocos de tempo | 487 blocos | 477 blocos | Divergência de 10 registros | Reconciliação por ID e intervalo |
| Sessão | `ATIVO`, task `20261201001` | contrato existente; alinhamento ainda pendente | Parcial | Reconciliar ciclo sessão–task–bloco |
| Apontamentos | 16 registros em `project_notes.json` | importação existente; cobertura a confirmar | Parcial | Comparar IDs e writers |
| Projeções | Kanban, Daily, relatórios e viewers | projeções existentes | Dependentes dos objetos | Atualizar após reconciliação |
| Governança/journal | logs, operações e salvaguardas | contratos parciais | Parcial | Validar replay, auditoria e autoridade |

## Achados importantes

- A divergência entre 165 tasks na fonte e 272 no SQLite impede assumir que o SQLite seja uma cópia confiável do domínio de tasks.
- A divergência entre 487 blocos na fonte e 477 no SQLite exige comparação por identificador antes de qualquer descarte ou complemento.
- `WAITING_REVIEW` é um estado administrativo válido de chegada e não bloqueia a migração dos demais objetos.
- A sessão corrente está `ATIVO` com task ativa; isso precisa ser reconciliado com os blocos sem alterar automaticamente a fonte do `asa-core`.
- A reclassificação por Redmine é futura e não deve ser misturada ao transporte dos objetos para o Slim.

## Fontes principais

- `asa-core/registry/projects/**/tasklist.json`
- `asa-core/registry/time_tracking.json`
- `asa-core/registry/session-state.json`
- `asa-core/registry/project_notes.json`
- `asa-core/registry/project-status-state.json`
- `asa-slim/data/asa-slim.sqlite`
- `docs/inventory/object-dependency-matrix-20261201.md`
- `docs/architecture/migration-strategy.md`
