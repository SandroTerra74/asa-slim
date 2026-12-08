# Revisão da prévia de migração do status operacional

**Data:** 08/12/2026  
**Task:** `20261201001` — ASA Core Slim  
**Resultado:** prévia aprovada; migração preservadora posteriormente autorizada e executada

## Evidências revisadas

- 40 projetos mantidos no escopo.
- 40 registros com `disposition: REQUIRES_REVIEW`.
- 0 registros graváveis.
- 23 projetos sem `manifest.json`.
- 2 projetos sem `tasklist.json`.
- 37 projetos sem status de manifesto observado.
- 1 projeto com atividade na data avaliada: `asa_core_slim`.

## Conclusão

O formato da prévia atende ao objetivo aprovado: manter todos os projetos, preservar observações de origem, deixar `status` nulo quando não houver decisão e explicitar as lacunas.

Fica adotada a regra administrativa: se um projeto não possuir status operacional válido, deverá possuir `administrative_status: WAITING_REVIEW`. Esse campo não pertence ao vocabulário operacional e não substitui `status`.

O campo `status: null` continua pertencendo à situação ainda não classificada. `WAITING_REVIEW` registra a necessidade administrativa de revisão e permite manter o projeto sob controle sem classificá-lo como `NÃO_INICIADO`.

## Próximo gate

O próximo gate deve decidir apenas o local persistente do campo administrativo e seu ciclo posterior, por exemplo `REVIEWED` após a revisão humana.

O writer e a alteração do painel continuam fora do escopo. A criação de `project-status-state.json` foi autorizada posteriormente e registrada no recibo de migração, sem alterar manifestos, tasks ou blocos.
