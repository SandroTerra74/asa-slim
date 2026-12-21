# Contrato da projeção WBS v1

## 1. Objetivo

Disponibilizar no ASA Core Slim uma visão read-only da estrutura WBS de um
projeto, derivada exclusivamente dos registros canônicos de projetos e tasks
já importados no Slim. A projeção serve à consulta operacional e não altera
tasks, projetos, blocos de tempo, apontamentos ou registros de governança.

## 2. Fonte de autoridade

A projeção consulta:

- `projects`: identificação e situação de reconciliação do projeto;
- `tasks`: `id`, `projeto`, `project_id`, `descricao`, `status`, `fase`,
  `gate`, `wbs_id`, `parent_task_id`, `ticket_ref`, `origem` e
  `reconciliacao_status`;
- `time_blocks`: somente para indicar o bloco ativo relacionado à task;
- `task_reconciliation_states`: quando disponível, para sinalizar
  reconciliação pendente ou divergência já registrada.

Não são permitidos nomes de fases, pais, dependências, progresso ou vínculos
inventados a partir da descrição textual da task.

## 3. Consulta proposta

```text
GET /api/projects/{project_id}/wbs
```

Parâmetros opcionais:

- `include_unclassified`: padrão `true`; mantém no retorno tasks sem WBS ou
  sem pai resolvido;
- `limit`: limite de tasks consideradas, respeitando o limite global de
  consulta do projeto.

A consulta deve retornar `persisted: false`, `mode: READ_ONLY_PROJECTION` e
`source_refs`, permitindo auditoria da origem da visão.

## 4. Envelope de resposta

```json
{
  "projection_id": "project-wbs",
  "project_id": "asa_core_slim",
  "status": "WBS_AVAILABLE",
  "generated_at": "2026-12-18T00:00:00.000Z",
  "mode": "READ_ONLY_PROJECTION",
  "persisted": false,
  "source_refs": ["projects", "tasks", "time_blocks", "task_reconciliation_states"],
  "summary": {
    "total_tasks": 0,
    "classified_tasks": 0,
    "unclassified_tasks": 0,
    "root_nodes": 0,
    "active_task_id": null,
    "active_block_id": null
  },
  "nodes": [],
  "unclassified_tasks": [],
  "diagnostics": []
}
```

## 5. Nó WBS

Cada nó representa uma task existente; a projeção não cria nós sintéticos.

```json
{
  "task_id": "20261218001",
  "project_id": "asa_core_slim",
  "wbs_id": "G4-C02",
  "parent_task_id": null,
  "description": "Reconciliação controlada do domínio de tasks",
  "status": "EM_ANDAMENTO",
  "fase": null,
  "gate": null,
  "ticket_ref": "TICKET-20261218-001",
  "is_active_task": false,
  "active_block_id": null,
  "children": []
}
```

Campos sem valor na fonte permanecem `null`. A ordem é determinística:
`wbs_id`, depois `task_id`, em ordem lexicográfica. A ordem dos filhos segue a
mesma regra.

## 6. Regras de classificação

### `WBS_AVAILABLE`

Usado quando o projeto foi encontrado, há tasks válidas no escopo e existe
estrutura WBS suficiente para montar a árvore. Uma task é classificada quando
possui `wbs_id`; seu pai, quando informado, deve ser resolvido entre as tasks
do mesmo projeto.

### `WBS_NOT_DEFINED`

Usado quando o projeto existe, mas nenhuma task do escopo possui `wbs_id`.
As tasks continuam disponíveis em `unclassified_tasks`. Isso não é erro da
task nem autorização para inferir uma WBS.

### `WBS_PENDING_RECONCILIATION`

Usado quando a fonte de tasks ou o estado de reconciliação indica divergência,
quarentena ou material ainda não conciliado que possa alterar a árvore. A
projeção pode apresentar os registros observados, mas deve deixar claro que a
estrutura não está apta a orientar progresso ou dependências.

### `WBS_INVALID`

Usado quando há inconsistência estrutural objetiva, como `parent_task_id`
apontando para uma task inexistente no mesmo projeto, WBS duplicada com
identidades incompatíveis ou ciclo de pais. O nó problemático não deve ser
silenciosamente descartado; permanece em `unclassified_tasks` ou em
`diagnostics` com a referência da task.

### `PROJECT_NOT_FOUND`

Usado quando `project_id` não existe na projeção de projetos. A resposta não
deve substituir o projeto por outro identificador semelhante.

## 7. Tarefas fora da árvore

`unclassified_tasks` deve preservar, no mínimo, `task_id`, `description`,
`status`, `wbs_id`, `parent_task_id`, `reconciliacao_status`, `origem` e um
`reason` dentre:

- `WBS_ID_MISSING`;
- `PARENT_TASK_ID_MISSING`;
- `PARENT_TASK_NOT_FOUND`;
- `PROJECT_SCOPE_MISMATCH`;
- `RECONCILIATION_PENDING`;
- `STRUCTURAL_CONFLICT`.

Uma task sem WBS não pode ser promovida artificialmente a raiz. Uma task com
WBS e pai inexistente também não pode ser anexada por aproximação textual.

## 8. Progresso e contexto operacional

O primeiro contrato não calcula percentual de progresso, conclusão de fase ou
dependência entre nós. O status exibido é o status canônico da task.

Quando houver sessão/bloco ativo, a resposta pode marcar o nó correspondente
com `is_active_task` e `active_block_id`. Essa marcação é contextual e não
altera o status da task nem abre ou encerra bloco.

## 9. Segurança e mutabilidade

- somente `GET` nesta fase;
- `persisted` deve ser sempre `false`;
- `writes` deve ser `[]` quando o envelope utilizar esse campo;
- nenhum refresh deve gravar cache operacional;
- falhas de leitura devem retornar diagnóstico explícito, sem fallback para
  outra fonte ou projeto;
- a projeção não deve expor credenciais ou payloads não necessários à visão.

## 10. Critérios para a próxima fase

Antes da implementação do resolvedor e da rota, devem ser aceitos:

1. matriz dos cinco estados acima;
2. regra de preservação de tasks não classificadas;
3. regra de não inferência;
4. ordenação determinística;
5. indicação read-only e `persisted:false`;
6. cenário sem WBS, cenário com árvore válida e cenário com pai órfão;
7. distinção entre task ativa/bloco ativo e estrutura WBS.

## 11. Visão analítica por assunto

O mesmo endpoint aceita `view=subject` para uma visão alternativa read-only.
Essa visão não altera a WBS nem cria uma classificação operacional. O assunto
é obtido somente de `assunto`, `tema` ou `subject` explícito no registro, ou de
catálogo temático documentado quando esse catálogo for formalmente fornecido.

Tasks sem fonte suficiente aparecem no grupo `Sem assunto classificado`, com
`source: UNCLASSIFIED`. O painel também oferece `view=unclassified` para
consulta direta das tasks fora da árvore.

