# Evidência de aceitação — `retomar:task` em `READ_ONLY_DRY_RUN`

Data: 09/12/2026  
Escopo: `asa-slim`  
Estado: VALIDADO EM FIXTURE; sem persistência canônica

## Resultado

O executor composto `retomar:task` foi implementado somente como prévia de execução. Ele não cria bloco, não altera status da task, não altera a sessão e não grava journal.

Comando de verificação:

```text
npm run smoke:retomar-task
```

Resultado:

```json
{"status":"OK","executor":"retomar-task","mode":"READ_ONLY_DRY_RUN","persisted":false,"scenarios":5}
```

## Cenários cobertos

1. caminho feliz com sessão ativa sem bloco aberto;
2. mesma operação repetida, preservando a chave de replay;
3. task pausada sem salvaguarda, exigindo revisão;
4. existência de outro bloco aberto, exigindo revisão;
5. divergência entre a task da sessão e a task solicitada, exigindo revisão.

O cenário de sessão ativa sem bloco foi aprovado como observação (`SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK`), não como erro. A abertura de um novo bloco aparece apenas no plano sintético.

## Regressão

Também passaram:

```text
npm run smoke:session-contract
npm run smoke:close-day
npm run smoke:executor-kernel
```

## Writer persistente em fixture

Após aceite do contrato, foi implementado o writer persistente isolado e validado em fixture. O cenário de escrita:

- cria um único bloco novo;
- ativa a task;
- alinha `session.task_ativa`;
- registra `COMMITTED_SYNC_PENDING`;
- retorna `REPLAY` na repetição da mesma operação;
- mantém backup dos objetos anteriores em caso de falha parcial.

Também foi injetada uma falha após a criação do bloco e antes da atualização da task. O resultado foi `FAILED_PARTIAL`, com o bloco criado identificado no backup do journal e sem retry automático.

O writer ainda não foi ligado ao painel nem executado contra o estado canônico do `asa-core`. A sincronização federada continua sendo uma etapa explícita posterior.
