# Gate de decisão: status operacional do projeto

**Data:** 08/12/2026  
**Task:** `20261201001` — ASA Core Slim  
**Decisão:** aprovada pelo operador

## Escopo aprovado

Ficam aprovados os quatro pontos submetidos após o inventário read-only:

1. `project-status-state.json` será a fonte canônica do status operacional do projeto.
2. O vocabulário operacional será `NÃO_INICIADO`, `EM_ANDAMENTO`, `PAUSADO` e `SEM_ANDAMENTO`.
3. Projetos sem status operacional resolvido serão tratados explicitamente como pendentes de revisão, sem classificação automática.
4. A migração será preservadora: manterá os valores de origem e não inferirá nem corrigirá estados históricos silenciosamente.

## Limites da aprovação original

Esta aprovação autoriza a preparação e execução de uma prévia de migração em modo `READ_ONLY_DRY_RUN`. Não autoriza ainda:

- criar ou preencher `registry/project-status-state.json`;
- alterar manifestos, tasks, blocos ou históricos;
- ativar writer;
- alterar painel visual;
- migrar dados em produção.

## Resultado posterior

Após autorização explícita, a migração preservadora foi executada em 08/12/2026. A fonte `asa-core/registry/project-status-state.json` foi criada com 40 registros, todos com `status: null` e `administrative_status: WAITING_REVIEW`. Nenhum valor de origem foi reescrito e nenhum status operacional foi inferido.

## Confirmações da revisão da prévia

- Todos os 40 projetos observados serão mantidos no inventário, inclusive os que perderam controle externo, para permitir reclassificação posterior.
- Manifestos, tasks, blocos, datas e demais valores de origem serão preservados como observações, sem conversão automática.
- O registro candidato poderá permanecer com `status: null`, `source_status`, evidências observadas e `disposition: REQUIRES_REVIEW`.
- Lacunas de `manifest.json`, `tasklist.json` ou outra fonte serão sinalizadas em todos os casos aplicáveis.
- A persistência somente poderá ser avaliada após revisão posterior da prévia e aprovação específica.

## Regra administrativa adicional

Um projeto sem status operacional válido deverá possuir `administrative_status: WAITING_REVIEW`. Esse campo é administrativo, não integra o vocabulário de `status` e não transforma a pendência em `NÃO_INICIADO`.

## Próxima entrega

Produzir uma prévia de migração que liste, por projeto:

- registro candidato no novo contrato;
- valores de origem preservados;
- campos não resolvidos;
- necessidade de revisão;
- nenhuma escrita realizada.

A prévia deverá ser revisada antes de qualquer gate de persistência.
