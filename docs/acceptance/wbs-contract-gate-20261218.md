# Gate de contrato da projeção WBS — 2026-12-18

## Escopo

Formalização do contrato read-only para o futuro visualizador WBS do ASA Core
Slim. Este gate não implementa rota, resolvedor ou alteração de dados.

## Entregável

- `docs/contracts/wbs-projection-v1.md`

## Decisões registradas

- A fonte é a projeção derivada de `projects`, `tasks`, `time_blocks` e,
  quando presente, do estado de reconciliação.
- `wbs_id` e `parent_task_id` são consumidos somente quando presentes nos
  registros; nenhuma relação é inferida do texto.
- Tasks sem classificação permanecem visíveis em `unclassified_tasks`.
- A visão não calcula progresso nem altera o ciclo de vida operacional.
- A consulta será `GET /api/projects/{project_id}/wbs`, com
  `mode: READ_ONLY_PROJECTION` e `persisted: false`.
- A implementação será feita em fase separada, após aceite deste contrato.

## Situação

`ACEITO_TECNICO_E_VISUAL`

## Implementação validada

- resolvedor read-only `project-wbs` implementado;
- endpoint `GET /api/projects/{project_id}/wbs` disponível;
- página `/wbs` integrada ao Kanban;
- tasks sem WBS preservadas fora da árvore;
- pais órfãos diagnosticados como `PARENT_TASK_NOT_FOUND`;
- WBS duplicadas diagnosticadas como `WBS_ID_DUPLICATED`;
- conflitos preservados com `STRUCTURAL_CONFLICT`;
- nenhum progresso ou hierarquia foi inferido;
- `persisted: false` confirmado na projeção.

## Evidências de validação

- `npm run smoke:wbs-projection` — OK, 4 cenários;
- `npm run smoke` — OK;
- endpoint real consultado para `asa_core_slim` — `WBS_NOT_DEFINED`;
- endpoint real consultado para `api_reversa_correios` — `WBS_PENDING_RECONCILIATION`;
- endpoint real consultado para `core_governance` — `WBS_INVALID`, com duplicidades exibidas;
- validação visual realizada em `/wbs` para `asa_core_slim` e `core_governance`.

## Limites conhecidos

- a árvore só possui relação pai-filho quando `parent_task_id` está persistido;
- códigos WBS pontuados não são convertidos automaticamente em hierarquia;
- a correção das duplicidades permanece responsabilidade da reconciliação da
  fonte, não do visualizador.

## Próximo gate

Implementar e testar o resolvedor read-only contra os cenários: WBS válida,
WBS ausente, reconciliação pendente e pai órfão.

