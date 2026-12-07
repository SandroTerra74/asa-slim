# Inventário das transições de sessão no asa-core — 07/12/2026

**Task de acompanhamento:** `20261201001` (`asa_core_slim`, F0).  
**Natureza:** observação de scripts e contratos; sem execução de transições, migração de dados ou aceite de writer.  
**Fonte operacional observada:** `SIMFRETE_2026/asa-core`. Os caminhos abaixo são relativos à sua raiz.

## Fronteira de autoridade

`registry/session-state.json` representa a sessão corrente. `registry/time_tracking.json` registra os blocos; `registry/projects/<projeto>/tasklist.json` determina o status da task; `registry/task_details.json` guarda a continuidade; `registry/governance-log.json` registra eventos. Um ponteiro para uma task não é, sozinho, prova de bloco ativo. O Slim não deve tratar uma transição de bloco como transição de sessão sem contrato explícito.

## Matriz observada

| Operação e fonte | Gatilho/autoridade observada | Efeitos observados | Limite para o Slim |
|---|---|---|---|
| Abrir bloco — `scripts/register-time-block.ps1` | Solicitação operacional para task elegível; rejeita outro bloco `EM_ANDAMENTO` | Cria bloco em `time_tracking`; coloca task `EM_ANDAMENTO`; escreve `session-state` como `ATIVO` com `task_ativa`; quando retoma task pausada, lê/atualiza continuidade em `task_details`; registra governança e sincroniza, salvo `SkipSync` | A operação coordena três objetos. O writer isolado de bloco no Slim não basta para reproduzi-la. |
| Pausar bloco — `scripts/pause-time-block.ps1` | Comando com task e horário de fim; exige bloco aberto daquela task | Fecha bloco como `PAUSADO`, calcula duração, pausa task, salva continuidade em `task_details`, registra governança e sincroniza, salvo `SkipSync` | Não altera `session-state`. Uma sessão `ATIVO` pode conservar o ponteiro da task sem bloco ativo até operação posterior. |
| Pausar sessão — `scripts/pause-session.ps1` | Comando de governança com resumo, pendências e task ativa | Fecha blocos abertos como `PAUSADO`; muda sessão para `PAUSA_LOGICA` por padrão; grava snapshot/última sessão e evento; sincroniza | Não foi localizada nesse script mudança explícita de status da task; conferir composição com outros comandos antes de copiar comportamento. |
| Retomar sessão — `scripts/resume-session.ps1` | Comando de governança; aceita sessão em `PAUSA_LOGICA`, `PAUSA_CONSOLIDADA` ou `ATIVO`; pode informar `ActiveTaskId` | Atualiza sessão para `ATIVO`, resumo e, se informado, ponteiro da task; valida estado, atualiza `last_session.md`, registra evento, sincroniza e inicia servidor de painéis, salvo opções de pular | Não cria bloco, não muda status da task e não verifica alinhamento com bloco ativo no próprio script. |
| Fechar dia — `scripts/close-day.ps1` → `scripts/pause-time-block.ps1` → `scripts/register-governance-close.ps1` | Comando formal de fechamento; recusa bloco aberto de data anterior | Pausa blocos do dia; projeta Daily; valida/sincroniza; muda sessão para `PAUSA_CONSOLIDADA`, limpa `task_ativa`, registra evento com chave de idempotência; encerra servidor de painéis, salvo opção | É uma orquestração de dia, não um simples `session.close`. Falha em etapa intermediária exige diagnóstico dos artefatos efetivamente escritos. |
| Fechamento de reconciliação — `scripts/register-governance-close.ps1` | Chamado pelo fechamento do dia; também verifica chave anterior no log | Se encontrar bloco aberto, pode marcá-lo `CONCLUIDO`; reconcilia sessão em replay; faz backup de sessão/log e registra evento | Não presumir equivalência entre fechamento de bloco `PAUSADO` no fluxo normal e `CONCLUIDO` no ramo direto deste script. |

## Invariantes e cenários de falha a confirmar

1. **Identidade:** somente uma sessão corrente e, no fluxo operacional normal, no máximo um bloco `EM_ANDAMENTO`; seu `task_id` deve corresponder à `task_ativa` quando a sessão exigir bloco.
2. **Estados separados:** `PAUSADO` no bloco, `PAUSADO` na task e `PAUSA_LOGICA`/`PAUSA_CONSOLIDADA` na sessão não são sinônimos.
3. **Janela sem bloco:** pausar apenas o bloco pode deixar sessão `ATIVO` sem bloco. A política de `src/writers/reconcile-session-policy.js` classifica `SESSION_ACTIVE_TASK_WITHOUT_ACTIVE_BLOCK` como `BLOCKED`, sem autocorreção. Definir se isso é etapa transitória admissível e qual operação deve completá-la.
4. **Retomada parcial:** `resume-session.ps1` pode tornar a sessão `ATIVO` antes da abertura do bloco. O diagnóstico do Slim não deve criar ou reassociar bloco automaticamente.
5. **Falha parcial:** os scripts tocam arquivos e sincronização em etapas. O inventário ainda não comprova atomicidade ponta a ponta. Registrar journal, backups, replay e reparação autorizada antes de qualquer writer composto.
6. **Horário retroativo:** `pause-time-block.ps1` aceita um `Fim` informado, valida que não precede o início e calcula duração. A sessão pode permanecer com timestamp atual; distinguir hora do evento de hora efetiva do bloco.
7. **Autoridade:** o diagnóstico `reconcile-session` do Slim é somente leitura; qualquer alteração de task, bloco ou sessão exige comando e autorização próprios.

## Decisão proposta para o próximo gate

Levar a A/E uma **política de transição composta** antes de especificar writer de `session`: quais estados intermediários são válidos, que comando inicia cada transição, ordem dos efeitos, tratamento de falhas e como o journal cobre task, bloco, sessão, continuidade e sincronização. Não escolher implementação nem ativar fonte operacional no Slim nesta etapa.

## Referências internas ao Slim

- `docs/objects/session.md`: contrato atual de `SESSION-CURRENT`, sem histórico de transições.
- `docs/acceptance/time-block-writers-gate-20261201.md`: aceite de writers isolados de bloco; coordenação com sessão pendente.
- `docs/acceptance/reconcile-session-policy-gate-20261202.md`: diagnóstico e política sem autocorreção.
- `docs/acceptance/session-time-alignment-gate-20261202.md`: alinhamento aceito para snapshot de 02/12, sem afirmar estado atual.

