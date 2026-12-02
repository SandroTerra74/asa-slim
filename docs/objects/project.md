# Objeto: `project`

O objeto `project` representa a identidade e o manifesto operacional de um
projeto do `asa-core`. Ele é a referência dos vínculos de tasks, apontamentos
e projeções, mas não substitui inicialmente os manifestos de origem.

## Fonte observada

`asa-core/registry/projects/<projeto>/manifest.json`.

## Contrato mínimo

- `id` e `name` identificam o projeto;
- `type` classifica o projeto;
- `status` usa o vocabulário operacional normalizado;
- `manifest_path` preserva a origem;
- `tasklist_path` preserva o vínculo com as tasks;
- `scope_path`, `priority`, `flow_type` e `observations` são metadados opcionais.

Manifestos sem o contrato `asa-core.project-manifest` v1 não são descartados,
mas entram como `QUARENTENA`, com `reconciliacao_status` explícito.

## Ferramenta futura de depuração

`project-manifest-audit` será implementado posteriormente como auditor
somente leitura para localizar manifestos ausentes, incompletos, divergências
entre diretório e identidade, e caminhos inválidos. Ele deverá produzir
relatório e backup quando uma correção for proposta, sem alterar fontes
automaticamente.
