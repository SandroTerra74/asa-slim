# Baseline da paridade operacional — `asa-core` × `asa-slim`

**Data:** 08/12/2026
**Status:** BASELINE INICIAL
**Regra:** classificação preliminar; não substitui a matriz detalhada por capacidade.

| Domínio | `asa-core` | `asa-slim` | Classificação inicial | Evidência atual | Próxima análise |
|---|---|---|---|---|---|
| Projetos/catálogo | manifestos, tasklists e registros | catálogo SQLite, API e `/projects` | `PARCIAL` | migração e aceite visual aprovados | comparar mutações e aliases |
| Status de projeto | comandos e registros de governança | `project_status_state`, histórico e UI | `PARCIAL` | estado administrativo preservado | comparar transições e autoridade |
| Tasks | tasklists federadas e fonte global histórica | `tasks`, repository e writers | `PARCIAL` | reconciliação e FKs aprovadas | comparar todos os writers |
| Blocos de tempo | `time_tracking.json` e comandos de tempo | `time_blocks` e writers | `PARCIAL` | reconciliação read-only aprovada | comparar ciclo completo e close-day |
| Sessão | `session-state` e salvaguarda | sessão SQLite e writers | `PENDENTE_EVIDENCIA` | gate de alinhamento existente | executar cenários equivalentes |
| Apontamentos | `project_notes.json` e adapters | repository, writers e associação relacional | `PARCIAL` | writers existentes; conversão é multi-alvo | comparar efeitos e replay |
| Governança/journal | salvaguardas, logs, sync e close-day | journal e scripts de persistência | `PARCIAL` | contratos e recibos parciais | comparar falhas e rollback |
| Importação/reconciliação | fontes federadas e sync | importadores e reconciliações | `PARCIAL` | reconciliação incremental documentada | definir rotina operacional |
| Projeções/painéis | projeções e painéis do Core | Kanban, Daily, KI Viewer e Reports | `PARIDADE` para o recorte validado | gate de projeções e aceite visual | ampliar cenários e filtros |

## Limites deste baseline

- não afirma paridade completa;
- não autoriza o Slim a substituir o Core;
- não classifica capacidades externas sem evidência executável;
- não inclui funcionalidades futuras do Planner ou integrações ainda não
  contratadas.

## Próximo artefato

O baseline deve ser expandido para uma matriz linha a linha, com uma linha por
capacidade e referência de evidência. Essa expansão corresponde aos gates G1 e
G2 da WBS de paridade operacional.
