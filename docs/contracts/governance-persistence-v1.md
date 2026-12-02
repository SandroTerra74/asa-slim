# Contrato de persistência do domínio `core_governance` v1

Este contrato transforma o snapshot aceito do domínio de Governança em dados
consultáveis no `asa-slim`. Ele não promove o Slim a fonte canônica e não
escreve no `asa-core`.

## Origem e idempotência

- origem lógica: `asa-core.registry.projects.core_governance`;
- snapshot de entrada: `reports/import-governance-domain-simulation.json`;
- cada registro mantém seu identificador original em `id_origem`;
- registros são identificados por `origem + id_origem`;
- quando a fonte fornece `idempotency_key`, ela também é preservada e deve ser
  única dentro do conjunto correspondente;
- reexecução do mesmo snapshot produz `REPLAY`, sem duplicação.

## Estrutura persistente

| Tabela | Chave de origem | Conteúdo |
|---|---|---|
| `governance_dependencies` | `dependency_id` | dependências entre fases, decisões, eventos e evidências |
| `governance_traceability_items` | `ticket_id` | tickets, tasks, WBS, estado, bloqueio e evidências |
| `governance_traceability_actions` | `action_id` | ações WBS, tickets, tasks, entregáveis e critérios |
| `governance_wave_bindings` | `binding_id` | vínculos task-wave e seu período de validade |

Listas variáveis (`task_ids`, `ticket_ids`, `evidence_paths`, `deliverables` e
`acceptance_criteria`) são armazenadas como JSON UTF-8 validável. O registro
também preserva `snapshot_ref`, `origem` e `source_payload` para auditoria e
reprocessamento controlado.

## Política de persistência

1. executar preflight e dry-run;
2. confirmar `READY_FOR_PERSISTENCE`, sem findings bloqueantes;
3. criar backup identificável da base Slim;
4. persistir em transação única;
5. reexecutar o mesmo `operation_id` como `REPLAY`;
6. validar contagens, unicidade e referências após a transação;
7. em falha, fazer rollback e preservar o relatório da operação.

## Limites

O contrato não corrige texto, não resolve divergências entre fontes, não
altera tasks, waves ou projetos e não executa promoção produtiva. A consulta
visual permanece derivada até o gate explícito de persistência.
