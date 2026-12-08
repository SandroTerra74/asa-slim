# Inventário das transições de sessão no asa-core — 07/12/2026

**Task de acompanhamento:** `20261201001` (`asa_core_slim`, F0).  
**Natureza:** observação de scripts e contratos; sem execução de transições, migração de dados ou aceite de writer.  
**Fonte operacional observada:** `SIMFRETE_2026/asa-core`. Os caminhos abaixo são relativos à sua raiz.

## Regra de leitura aprovada nesta revisão

Há três perguntas distintas. **Projeto com atividade no dia** significa que existe pelo menos um bloco de tempo da data vinculado a uma de suas tasks. **Task com atividade no dia** significa que existe pelo menos um bloco da data vinculado a ela. Essas duas respostas continuam verdadeiras após o fechamento do bloco e não exigem que ele esteja aberto. **Bloco aberto agora** significa somente que o próprio bloco está aberto (`EM_ANDAMENTO`, sem fim, na representação atual). Na virada do dia, a atividade diária é recalculada para a nova data. Uma task pode ter atividade no dia e estar formalmente `PAUSADO` ou `CONCLUIDO`: atividade diária e status de ciclo de vida são campos diferentes.

O **status do projeto** responde outra pergunta: o projeto foi iniciado e continua em curso (`EM_ANDAMENTO`), está pausado (`PAUSADO`) ou ainda não começou (`NÃO_INICIADO`)? Pausar ou concluir uma task não pausa o projeto; pode-se abrir outra task do mesmo projeto. Iniciar uma task de **outro** projeto pausa o projeto que estava `EM_ANDAMENTO` e ativa o novo. O fechamento diário também pausa o projeto em curso. `NÃO_INICIADO` é preferível a `SEM_ANDAMENTO`, que poderia ser confundido com ausência de atividade apenas hoje. Essas regras são o contrato conceitual solicitado; os scripts atuais ainda não as implementam como transições próprias de status de projeto.

**Bloco de tempo:** no modelo conceitual, só há duas situações: `ABERTO` e `FECHADO`. Motivo do fechamento, duração e resultado são dados do evento, não novos estados de abertura. Os valores históricos `PAUSADO` e `CONCLUIDO` dos scripts precisam ser mapeados para `FECHADO` antes de qualquer mudança no schema operacional. **Deve existir no máximo um bloco aberto por vez** no escopo operacional aqui analisado.

`session-state.estado = ATIVO` representa o contexto de governança retomado; não afirma, por si, que exista um bloco ativo. `session-state.task_ativa` é ponteiro de contexto, não prova de execução temporal. O status formal do projeto também não deve ser inferido exclusivamente da expressão “em andamento no dia”. A existência do bloco é a fonte da projeção diária; nenhum comando precisa gravar um segundo status diário em projeto ou task.

| Situação na data consultada | Projeto com atividade no dia | Task com atividade no dia | Bloco aberto agora |
|---|---|---|---|
| Nenhum bloco registrado hoje | Não | Não | Não |
| Bloco aberto hoje para a task | Sim | Sim | Sim |
| Último bloco de hoje encerrado; nenhum aberto | Sim | Sim | Não |
| Bloco de ontem, nenhum de hoje | Não | Não | Não |

## Hierarquia dos comandos: intenção e autoridade

O comando de nível superior governa a **sessão**; o comando de task governa a **task e seu bloco**; o bloco registra o **intervalo efetivo**; o projeto mantém seu **próprio status** e recebe uma projeção diária dos blocos de suas tasks. Um comando pode coordenar objetos subordinados quando seu contrato o exige, mas o efeito em cada objeto deve ser explícito e auditável. Esta tabela é o contrato conceitual a reconciliar com os scripts; a matriz seguinte registra o que os scripts fazem hoje.

| Comando canônico | Responsabilidade conceitual | Efeito esperado nos objetos |
|---|---|---|
| `governance:retomar` | Retomar o contexto da sessão | Sessão `ATIVO`; não declarar task em execução nem criar bloco apenas por retomar contexto. |
| `retomar:task` (`task:retomar`) | Retomar trabalho em uma task elegível | Abrir **novo** bloco dessa task, desde que não haja outro aberto; registrar início e atividade no dia. Colocar seu projeto em `EM_ANDAMENTO`; se o projeto anterior era outro, colocá-lo em `PAUSADO`. |
| `pausar:task` (`task:pausar`) | Interromper o trabalho na task | Fechar seu bloco aberto, marcar a task `PAUSADO` e registrar fim/duração/continuidade. Manter o status do projeto; preservar a atividade registrada no dia. |
| `finalizar:task` (`task:finalizar`) | Concluir a task | Encerrar eventual bloco aberto e marcar o ciclo da task como `CONCLUIDO`; preservar o histórico de trabalho do dia. |
| `governance:pausa` | Pausar o contexto da sessão | Encerrar bloco aberto com hora efetiva e colocar sessão em `PAUSA_LOGICA`; não retirar da task/projeto o registro de atividade já ocorrida no dia. |
| `governance:fechar_dia` | Fechar a jornada | Encerrar blocos abertos, consolidar Daily e sync, fechar a sessão e pausar o projeto em curso; a atividade do dia continua consultável no histórico. |

Não há comando de **projeto** necessário para ligar ou desligar “teve atividade no dia”: é uma consulta por data. O projeto passa a `PAUSADO` somente ao iniciar uma task de outro projeto ou ao fechar o dia; `pausar:task` e `finalizar:task` não o pausam. `governance:parar` foi descontinuado, sem substituição automática por `governance:fechar_dia`. `governance:resume` aparece no catálogo como retomada curta, mas seu texto diz que reabre bloco; a ADR-094 também diz que `governance:retomar` cria novo bloco, enquanto o script `resume-session.ps1` apenas retoma a sessão. Sua relação com `retomar:task` precisa ser resolvida antes de escolher um caminho operacional. `governance:debug` apenas diagnostica.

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

1. **Identidade:** somente uma sessão corrente e, obrigatoriamente, no máximo um bloco aberto; se houver bloco aberto, seu `task_id` deve corresponder à task em foco da sessão.
2. **Estados separados:** `PAUSADO` no bloco, `PAUSADO` na task e `PAUSA_LOGICA`/`PAUSA_CONSOLIDADA` na sessão não são sinônimos.
3. **Sessão sem bloco:** pausar apenas o bloco pode deixar sessão `ATIVO` sem bloco; `resume-session.ps1` também pode tornar a sessão `ATIVO` antes de abrir bloco. Pela regra acima, ambos são estados válidos. A política atual de `src/writers/reconcile-session-policy.js` classifica `SESSION_ACTIVE_TASK_WITHOUT_ACTIVE_BLOCK` como `BLOCKED`: é uma divergência do diagnóstico do Slim, não evidência de erro operacional nem autorização para autocorreção.
4. **Status formal da task:** `pause-time-block.ps1` grava `PAUSADO` na task, e `register-time-block.ps1` grava `EM_ANDAMENTO` ao abrir bloco. Isso não pode ser usado para calcular “teve atividade hoje”; essa resposta vem do histórico de blocos. O catálogo de verbos diz ao mesmo tempo que `pausar:task` move a task para `PAUSADO` e “apenas fecha o bloco”; esse duplo sentido deve ser saneado no contrato antes de alterar scripts.
5. **Falha parcial:** os scripts tocam arquivos e sincronização em etapas. O inventário ainda não comprova atomicidade ponta a ponta. Registrar journal, backups, replay e reparação autorizada antes de qualquer writer composto.
6. **Horário retroativo:** `pause-time-block.ps1` aceita um `Fim` informado, valida que não precede o início e calcula duração. A sessão pode permanecer com timestamp atual; distinguir hora do evento de hora efetiva do bloco.
7. **Autoridade:** o diagnóstico `reconcile-session` do Slim é somente leitura; qualquer alteração de task, bloco ou sessão exige comando e autorização próprios.

## Decisão proposta para o próximo gate

Levar a A/E apenas a **hierarquia de comandos e os dois conflitos semânticos** já identificados: (1) sessão `ATIVO` sem bloco é válida, apesar do bloqueio atual no Slim; (2) `PAUSADO`/`EM_ANDAMENTO` da task são status formais, não sinônimos de atividade no dia. Fechar também o sentido de `governance:resume` diante de `retomar:task`. Só então definir alterações de diagnóstico ou writers. Não escolher implementação nem ativar fonte operacional no Slim nesta etapa.

## Referências internas ao Slim

- `docs/objects/session.md`: contrato atual de `SESSION-CURRENT`, sem histórico de transições.
- `docs/acceptance/time-block-writers-gate-20261201.md`: aceite de writers isolados de bloco; coordenação com sessão pendente.
- `docs/acceptance/reconcile-session-policy-gate-20261202.md`: diagnóstico e política sem autocorreção.
- `docs/acceptance/session-time-alignment-gate-20261202.md`: alinhamento aceito para snapshot de 02/12, sem afirmar estado atual.
- `governance/config/verbs.json` e `governance/adrs/ADR-094.md` no asa-core: nomenclatura dos comandos e divergência sobre abertura automática de bloco na retomada da sessão.
- `governance/protocolos/descontinuacao-governance-parar-2026-12-07.md` no asa-core: retira `governance:parar` do uso operacional, preservando seu histórico.

