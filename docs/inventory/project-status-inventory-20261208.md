# Inventário read-only do status operacional de projetos

**Data de avaliação:** 08/12/2026 09:00 BRT (referência `2026-12-08T12:00:00Z`)  
**Modo:** `READ_ONLY_INVENTORY`  
**Fonte:** `SIMFRETE_2026/asa-core`  
**Artefato detalhado:** `reports/project-status-inventory-20261208.json`

## Objetivo

Este inventário foi produzido exclusivamente para fundamentar a decisão sobre a fonte canônica do status operacional do projeto. Ele não é fonte de status, não altera registros do `asa-core`, não cria `project-status-state.json` e não alimenta o painel visual.

## Resultado resumido

- Projetos observados: **40**.
- Projetos avaliáveis como status operacional: **0**.
- Projetos classificados como `REQUIRES_REVIEW`: **40**.
- Projetos com atividade registrada na data de avaliação: **1** (`asa_core_slim`).
- Fonte canônica `registry/project-status-state.json`: **inexistente**.

## Leitura dos dados

Todos os projetos permanecem com `project_status: NÃO_RESOLVIDO`. Esse valor é deliberadamente diagnóstico e não equivale a `NÃO_INICIADO`, `EM_ANDAMENTO`, `PAUSADO` ou `SEM_ANDAMENTO`.

O inventário encontrou evidências auxiliares — status de tasks, blocos, atividade por data e, quando existente, status de manifesto — mas não as utiliza para inferir o status do projeto. Isso preserva a decisão de não corrigir ou migrar valores históricos silenciosamente.

Para 08/12/2026, o único projeto com bloco registrado na data foi `asa_core_slim`, com o bloco `TT-20261208-001` aberto. Essa informação responde apenas à pergunta “houve atividade hoje?”; não resolve o status operacional do projeto.

`api_reversa_correios` possui tasks e blocos históricos, sem bloco aberto na data de avaliação. Isso também não autoriza classificá-lo como pausado, sem andamento ou não iniciado.

## Decisão que o inventário suporta

O ambiente possui dados suficientes para confirmar a necessidade de uma fonte própria de status operacional, mas não para preenchê-la por inferência segura. O próximo gate deve decidir:

1. aprovação do contrato `project-status-state`;
2. formato da migração preservadora, mantendo os valores de origem;
3. tratamento dos projetos que iniciarão sem status operacional resolvido;
4. autorização posterior para persistência, após validação do dry-run.

Até esse gate, o inventário deve permanecer somente como evidência de análise.
