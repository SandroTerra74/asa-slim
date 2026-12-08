# Gate `project:init` — F1

**Data:** 08/12/2026
**Status:** READY_FOR_GATE
**Base:** executor kernel F0

## Implementado

- contrato `validateProjectInitCommand`;
- `ProjectInitExecutor`;
- criação transacional de projeto e task inicial;
- vínculo `tasks.project_id`;
- preflight de colisão de projeto e task;
- journal, replay e falha pelo executor kernel;
- smoke isolado em `scripts/smoke-project-init.js`.

## Validação

```text
npm run smoke:project-init   -> OK
npm run smoke:executor-kernel -> OK
npm run smoke                -> OK
node --check                 -> OK
```

Checks realizados:

- projeto criado uma única vez;
- task inicial criada com vínculo relacional;
- repetição da mesma operação retornou `REPLAY`;
- novo operation ID para o mesmo projeto foi recusado;
- nenhuma duplicação de projeto ou task.

## Fronteira desta versão

O executor cria o scaffold operacional no SQLite do Slim:

- registro em `projects`;
- task inicial em `tasks`;
- journal da operação;
- referências de manifesto, tasklist e escopo.

Ele ainda não cria diretórios e arquivos físicos no `asa-core`, nem executa
sincronização federada. Essas responsabilidades pertencem ao ambiente de
preparação/cutover e não devem ser introduzidas silenciosamente neste writer.

## Próximo passo após aceite

Definir se o `project:init` deve também publicar projeções do Slim e qual
contrato de manifesto será mantido para o cutover. Depois disso, avançar para o
contrato de sessão (`G4-A05`) antes do `governance:close_day`.
