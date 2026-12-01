# Gate de integração das projeções — 01/12/2026

**Task:** `20261201001`  
**Projeto:** `asa_core_slim`  
**Gate:** `PROJECTIONS_INTEGRATION`  
**Modo:** validação somente leitura

## Escopo

Foram confrontadas as quatro projeções implementadas no Slim:

- Kanban;
- Daily;
- KI Viewer;
- Relatórios.

A validação utilizou a mesma base canônica e verificou contagens de tasks e
blocos, presença da sessão, alinhamento entre `session.task_ativa` e o bloco
ativo, totalização de blocos nos relatórios e ausência de diagnósticos no KI
Viewer.

## Resultado

O resultado automatizado foi `APPROVED`. O relatório completo está em
`reports/projections-integration-gate-20261201.json`.

## Aceite visual do operador

Aceite confirmado em 01/12/2026:

- Kanban: filtros de status testados, inclusive resultado vazio quando
  aplicável;
- Daily: consulta por data validada, com blocos, horas, apontamentos,
  atividade em andamento e pendências exibidos;
- KI Viewer: filtros `CONCLUIDO` e `PLANEJADO` validados, com sessão, task
  ativa, bloco ativo e cards coerentes;
- Relatórios: filtro `SUSPENSO` validado, com 2 blocos, 3,23 horas e 2
  projetos agregados.

No KI Viewer, o indicador geral de tasks permanece representando a fonte
completa; o filtro restringe os cards retornados. Isso é comportamento
intencional e diferente da contagem de itens filtrados.

Nenhuma projeção foi persistida como tabela derivada e nenhuma fonte do
`asa-core` foi alterada. As telas permanecem somente leitura; writers e
controles operacionais continuam separados.

## Próximo encaminhamento

Com este gate aprovado, a próxima decisão é escolher se a evolução seguirá
para writers de consulta/refresh ou para writers operacionais. Essa decisão
deve ser registrada separadamente, sem misturar projeção com mutação.

## Consulta e refresh

O Slim adotou `ProjectionQueryService` como handler de consulta e refresh. A
rota `GET /api/projections/refresh?projection_id=...` retorna
`READ_ONLY_REFRESH` com `persisted: false`. Ela recompõe a visão sob demanda e
não cria cache, journal ou alteração nos objetos de origem.
