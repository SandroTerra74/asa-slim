# Documentação do ASA Core Slim

Este diretório concentra a documentação oficial do projeto.

## Arquitetura

- [Importador de apontamentos](migration/import-apontamentos.md)

- [Processo GitFlow](governance/gitflow-process.md)

- [Arquitetura do ASA Core Slim](architecture/asa-slim-architecture.md)
- [Estratégia de migração](architecture/migration-strategy.md)
- [Inventário inicial do asa-core](inventory/asa-core-inventory-20261201.md)
- [Matriz de dependências por objeto](inventory/object-dependency-matrix-20261201.md)
- [Inventário das transições de sessão no asa-core](inventory/session-transitions-20261207.md)
- [Estado operacional do projeto: contrato para decisão de A/E](inventory/project-operational-status-20261207.md)
- [Inventário read-only do status operacional](inventory/project-status-inventory-20261208.md)
- [Gate de decisão do status operacional](acceptance/project-status-decision-gate-20261208.md)
- [Revisão da prévia de migração do status](acceptance/project-status-migration-preview-review-20261208.md)
- [Aceite do gate SQLite/UI](acceptance/project-status-sqlite-ui-gate-20261208.md)
- [Aceite visual da migração do catálogo](acceptance/project-catalog-migration-visual-gate-20261208.md)
- [Inventário geral da migração](inventory/slim-migration-inventory-20261208.md)
- [WBS da migração federada](migration/wbs-slim-migration-20261208.md)
- [Reconciliação de tasks](inventory/task-reconciliation-20261208.md)
- [Dry-run de reconciliação de tasks](acceptance/task-reconciliation-dry-run-20261208.md)
- [Listagem das tasks legadas do SQLite](inventory/task-legacy-only-sqlite-20261208.md)
- [Gate da classificação auxiliar de tasks](acceptance/task-reconciliation-state-gate-20261208.md)

## Domínios

- [Governança](domains/governance.md)
- [Inventário do domínio core_governance](domains/governance-inventory.md)
- [Contrato do domínio governance v1](contracts/governance-domain-v1.md)
- [Gate do inventário do domínio governance](acceptance/governance-domain-inventory-gate-20261202.md)
- [Registro de trabalho](domains/work-records.md)
- [Tempo](domains/time.md)
- [Writers](domains/writers.md)
- [Projeções](domains/projections.md)

## Objetos migráveis

- [Apontamento](objects/apontamento.md)
- [Task](objects/task.md)
- [Bloco temporal](objects/time-block.md)
- [Sessão](objects/session.md)
- [Projeto](objects/project.md)

## Contratos

- [Contrato do apontamento v1](contracts/apontamento-v1.md)
- [Contrato da task v1](contracts/task-v1.md)
- [Contrato do project v1](contracts/project-v1.md)
- [Consulta de projetos v1](contracts/project-query-v1.md)
- [Auditor de manifestos de projetos v1](contracts/project-manifest-audit-v1.md)
- [Gate do auditor de manifestos](acceptance/project-manifest-audit-gate-20261202.md)

## Writers

- [Writer register-apontamento](writers/register-apontamento.md)
- [Writer update-apontamento](writers/update-apontamento.md)
- [Writer inactivate-apontamento](writers/inactivate-apontamento.md)
- [Writer convert-apontamento](writers/convert-apontamento.md)
- [Dry-run register-task](writers/register-task-dry-run.md)
- [Writer register-task](writers/register-task.md)
- [Dry-run update-task](writers/update-task-dry-run.md)
- [Writer update-task](writers/update-task.md)
- [Contrato e dry-run de status da task](writers/change-task-status-dry-run.md)
- [Writer change-task-status](writers/change-task-status.md)
- [Contrato e dry-run de register-time-block](writers/register-time-block-dry-run.md)
- [Writer register-time-block](writers/register-time-block.md)
- [Contrato e dry-run de pause-time-block](writers/pause-time-block-dry-run.md)
- [Writer pause-time-block](writers/pause-time-block.md)
- [Contrato e dry-run de resume-time-block](writers/resume-time-block-dry-run.md)
- [Writer resume-time-block](writers/resume-time-block.md)
- [Contrato e dry-run de close-time-block](writers/close-time-block-dry-run.md)
- [Writer close-time-block](writers/close-time-block.md)
- [Contrato e dry-run de suspend-time-block](writers/suspend-time-block-dry-run.md)
- [Writer suspend-time-block](writers/suspend-time-block.md)
- [Contrato e dry-run de save-session](writers/save-session-dry-run.md)
- [Writer save-session](writers/save-session.md)
- [Contrato e dry-run de reconcile-session](writers/reconcile-session-dry-run.md)

## Aceites

- [Aceite do piloto de apontamentos](acceptance/apontamento-piloto-20261201.md)
- [Aceite da importação parcial de tasks](acceptance/task-importacao-parcial-20261201.md)
- [Gate de integração das projeções](acceptance/projections-integration-gate-20261201.md)
- [Gate dos writers de apontamento](acceptance/apontamento-writers-gate-20261201.md)
- [Gate do register-task](acceptance/register-task-gate-20261201.md)
- [Gate do update-task](acceptance/update-task-gate-20261201.md)
- [Gate do change-task-status](acceptance/change-task-status-gate-20261201.md)
- [Gate do register-time-block](acceptance/register-time-block-gate-20261201.md)
- [Gate do pause-time-block](acceptance/pause-time-block-gate-20261201.md)
- [Gate do resume-time-block](acceptance/resume-time-block-gate-20261201.md)
- [Gate do close-time-block](acceptance/close-time-block-gate-20261201.md)
- [Gate dos writers de time-block](acceptance/time-block-writers-gate-20261201.md)
- [Gate do save-session](acceptance/save-session-gate-20261201.md)
- [Gate do reconcile-session diagnóstico](acceptance/reconcile-session-diagnostic-gate-20261201.md)
- [Gate da política do reconcile-session](acceptance/reconcile-session-policy-gate-20261202.md)
- [Gate de reconciliação do project](acceptance/project-reconciliation-gate-20261202.md)
- [Gate da consulta de projetos](acceptance/project-query-gate-20261202.md)
- [Gate visual da consulta de projetos](acceptance/project-query-ui-gate-20261202.md)
- [Gate visual da consulta de Governança](acceptance/governance-query-ui-gate-20261202.md)
- [Contrato de persistência do domínio governance](contracts/governance-persistence-v1.md)
- [Gate de persistência do domínio governance](acceptance/governance-persistence-gate-20261202.md)
- [Gate da consulta persistida de governance](acceptance/governance-persisted-query-gate-20261202.md)
- [Gate de reconciliação cross-domain de governance](acceptance/governance-cross-domain-reconciliation-gate-20261202.md)
- [Gate de autoridade dos waves de governance](acceptance/governance-wave-authority-gate-20261202.md)
- [Gate de reconciliação das tasks](acceptance/task-reconciliation-gate-20261202.md)
- [Gate de reconciliação dos time-blocks](acceptance/time-block-reconciliation-gate-20261202.md)
- [Gate de alinhamento session-time-block](acceptance/session-time-alignment-gate-20261202.md)
