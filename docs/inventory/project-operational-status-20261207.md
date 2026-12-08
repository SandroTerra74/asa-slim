# Estado operacional do projeto — contrato para decisão de A/E

**Data:** 07/12/2026. **Task:** `20261201001` (`asa_core_slim`, F0). **Natureza:** regras de negócio confirmadas pelo operador, diagnóstico da implementação atual e proposta de fonte; sem autorização de writer, migração ou mudança do painel.

## Perguntas que o painel deve responder

| Pergunta | Resposta | Fonte conceitual |
|---|---|---|
| Qual é a situação operacional do projeto? | `NÃO_INICIADO`, `EM_ANDAMENTO`, `PAUSADO` ou `SEM_ANDAMENTO` | Transições do trabalho, fechamento do dia e política de inatividade. |
| Houve atividade no projeto hoje? | Sim/não; pode ser verdadeiro mesmo se o projeto estiver `PAUSADO`. | Blocos de tempo das tasks do projeto que intersectam a data consultada. |
| Há trabalho sendo cronometrado agora? | Sim/não; se sim, qual task e projeto. | No máximo um bloco aberto. |

O status da task é independente. Uma task `PAUSADO` ou `CONCLUIDO` não altera, sozinha, o status do projeto. `NÃO_INICIADO` significa que o trabalho no projeto ainda não começou; `SEM_ANDAMENTO` significa que o projeto já começou, mas não teve interação operacional qualificadora dentro da política de inatividade. A ordenação por última interação usa o histórico de atividade e não altera o status operacional.

`EM_ANDAMENTO` não é indefinido: deve ser reavaliado pela última interação canônica. A política recomendada é configurável, com padrão de 5 dias úteis contados a partir do próximo dia útil após a última interação. `PAUSADO` é uma decisão explícita e permanece assim até nova retomada; não deve expirar automaticamente para `SEM_ANDAMENTO`.

Toda interação canônica do projeto renova a atividade, inclusive interações de task, bloco, continuidade, atualização e arquivamento. Consultas, sincronizações automáticas e planos futuros não renovam sozinhos a atividade.

## Transições confirmadas

| Evento | Antes | Depois | Efeito que não ocorre |
|---|---|---|---|
| Criar ou planejar projeto/task | Projeto novo `NÃO_INICIADO` | `NÃO_INICIADO` | Não abre bloco nem inicia projeto. |
| Abrir primeiro bloco de uma task em A | A `NÃO_INICIADO` | A `EM_ANDAMENTO` | Não inicia projeto por um comando próprio. |
| Abrir novo bloco em outra task de A | A `EM_ANDAMENTO` | A `EM_ANDAMENTO` | Não pausa A ao trocar de task. |
| Pausar ou finalizar task de A | A `EM_ANDAMENTO` | A `EM_ANDAMENTO` | Não pausa A mesmo sem bloco aberto. |
| Abrir bloco de task em B depois de A | A `EM_ANDAMENTO`; B `NÃO_INICIADO` ou `PAUSADO` | A `PAUSADO`; B `EM_ANDAMENTO` | Não apaga a atividade anterior de A. |
| Voltar a abrir bloco em A depois de B | B `EM_ANDAMENTO`; A `PAUSADO` | B `PAUSADO`; A `EM_ANDAMENTO` | Não reabre bloco anterior. |
| `governance:pausa` ou `governance:retomar` | Projeto em curso | Mesmo status do projeto | A pausa ou retomada da sessão, sozinha, não troca projeto. |
| `governance:fechar_dia` / fluxo `close-day` | Projeto em curso `EM_ANDAMENTO` | Projeto `PAUSADO` | Não apaga a resposta “teve atividade hoje”. |
| Decorrer da política de inatividade sem interação canônica | Projeto `EM_ANDAMENTO` | Projeto `SEM_ANDAMENTO` | Não equivale a `PAUSADO` e não apaga o histórico. |
| Nova abertura de bloco após `SEM_ANDAMENTO` | Projeto `SEM_ANDAMENTO` | Projeto `EM_ANDAMENTO` | Não reabre bloco anterior. |

`governance:parar` foi descontinuado em 07/12/2026 e não participa desta matriz. Fechar dia deve pausar o projeto em curso mesmo se o último bloco já tiver sido fechado; por isso o projeto em curso precisa ser conhecido antes de limpar o contexto da sessão. Se não houver projeto em curso, o fechamento não inventa uma transição de projeto.

O Planner fornece timezone `America/Sao_Paulo`, dias úteis `1, 2, 3, 4, 5` e alerta de prazo de 24 horas. A política específica está em `asa-core/governance/config/project-status-policy.json`, como JSON estático e genérico, sem formulário de edição. A verificação de inatividade deve ocorrer em cada sync e também no fechamento diário, antes da consolidação final. O alerta de `SEM_ANDAMENTO` permanece até nova interação canônica, inclusive arquivamento. Alertas de revisão por inatividade e alertas de datas futuras são sinais distintos. O estado “não lido” do alerta fica fora do primeiro recorte e não bloqueia a implementação.

## Invariantes e casos de aceitação

1. No máximo **um** projeto pode estar operacionalmente `EM_ANDAMENTO` no contexto corrente, e no máximo **um** bloco pode estar aberto. A presença de projeto `EM_ANDAMENTO` não exige bloco aberto, mas exige atividade dentro da política de inatividade.
2. Ao iniciar B, um bloco aberto de A deve ser fechado explicitamente antes da abertura do bloco de B; nenhuma troca silenciosa de horas. A ordem e o tratamento de falhas da transição conjunta ainda exigem desenho de A/E.
3. Duas tasks de A podem ser trabalhadas em sequência: finalizar a primeira e abrir a segunda mantém A `EM_ANDAMENTO`.
4. Pausar a última task aberta de A mantém A `EM_ANDAMENTO` até o início de trabalho em outro projeto ou o fechamento diário.
5. Projeto A e B podem ter atividade no mesmo dia; depois da troca, somente B fica `EM_ANDAMENTO`. O filtro “teve atividade hoje” retorna ambos.
6. Repetir um mesmo evento por replay não deve duplicar transições. Se dados legados apontarem dois projetos em `EM_ANDAMENTO` ou não identificarem o projeto em curso, produzir diagnóstico antes de qualquer correção.
7. A migração deve preservar os registros e valores existentes como estão. Não deve inferir status operacional ausente nem corrigir dados históricos sem evidência; a situação será tratada em revisão posterior.

## Confronto com as fontes atuais

| Fonte atual | O que representa hoje | Consequência para este contrato |
|---|---|---|
| `registry/projects/<id>/manifest.json`, importado pelo `project` v1 do Slim | Cadastro/ciclo do projeto. Exemplo real: `asa_core_slim` está `PLANEJADO`; o validador aceita `DISCOVERY`, `PLANEJADO`, `EM_ANDAMENTO`, `CONCLUIDO`. | Não usar `manifest.project.status` como campo dos estados operacionais. Preservar o contrato de importação v1 e migrar seus valores como estão. |
| `registry/projects/<id>/tasklist.json` | Status individual das tasks. | Não inferir a pausa do projeto da pausa de uma task. |
| `registry/time_tracking.json` | Blocos e horários; scripts atuais usam `EM_ANDAMENTO`, `PAUSADO` e `CONCLUIDO` nos blocos. | Fonte para atividade na data e bloco aberto; não informa sozinho a pausa do projeto após fechar o bloco. A simplificação conceitual `ABERTO`/`FECHADO` exige mapeamento antes de mudar dados. |
| `registry/session-state.json` | Estado da sessão e `task_ativa`, um ponteiro de contexto. | Pode apontar para a última task sem bloco; não substitui um status operacional de projeto. No fechamento diário o ponteiro é limpo. |
| `projects/asa-wcc/historico-status.json` | Histórico de revisões e maturidade do projeto; o exemplo corrente usa `CONTROLLED_PILOT`. | Não converter o campo `current.status` em status operacional sem revisar seu contrato e consumidores. |
| `projects/asa-wcc/dashboard.html` | Calcula `p.status` pela contagem de tasks `EM_ANDAMENTO`, tasks `PAUSADO` e concluídas; também ordena por última interação. Usa a apresentação `SEM ANDAMENTO` em um ramo atual. | Hoje uma task pausada pode mudar o badge do projeto e mais de uma task ativa pode marcar vários projetos em andamento. A leitura do painel precisa ser separada em status operacional e atividade na data; o vocabulário canônico deve ser `SEM_ANDAMENTO`. |
| `governance/governance-control.md` e ADR-073 | Precedência de status de tasks e leitura agregada/explicita do projeto. | A regra de agregação conflita com o estado operacional decidido nesta rodada; registrar uma decisão de substituição antes de alterar o painel. |

## Proposta de autoridade para A/E

Recomendo uma **fonte canônica distinta** para o estado operacional corrente do projeto, identificada por `project_id`, status, evento causador, instante efetivo e referência de auditoria. A fonte deve preservar a identidade do projeto e a transição de A para B como uma mudança verificável. Seu formato físico e a coordenação com o comando que abre blocos ficam para A/E. O painel lê essa fonte para o badge de status e calcula “teve atividade hoje” a partir dos blocos. O manifesto continua a registrar cadastro/ciclo; o histórico de status existente continua a registrar revisões e maturidade.

Alternativa a avaliar: derivar o estado operacional apenas de uma sequência completa e ordenada de eventos. Ela só é segura se os eventos registrarem explicitamente a troca de projeto, o fechamento diário e replays, inclusive quando não havia bloco aberto. O histórico disponível ainda não comprova isso. Não reconstruir status de projetos legados a partir de uma task `PAUSADO` ou da data de última interação sem regra de migração aprovada.

## Decisões técnicas pendentes de A/E

1. Dono e local da fonte canônica do estado operacional; nome e versão do contrato, sem sobrescrever `project.status` v1 nem `historico-status.current.status`.
2. Como o comando de abertura de bloco coordena task, bloco, sessão e os dois projetos na troca A → B; ordem, idempotência, journal e recuperação de falha parcial.
3. Como o fechamento diário identifica o projeto em curso, registra a pausa antes de limpar `task_ativa` e preserva a data efetiva.
4. Como executar a migração preservadora de todos os projetos sem reinterpretar estados históricos.
5. Como o Slim consulta o novo estado durante a migração, mantendo os valores de origem disponíveis para revisão.

**Gate de saída desta análise:** A/E aprova a fonte, as regras de reconstrução/migração e o contrato de cada comando. Só depois especificar writer e mudança de UI. Nenhuma alteração operacional decorre deste documento.

## Referências

- `docs/inventory/session-transitions-20261207.md`, `docs/objects/project.md`, `docs/contracts/project-v1.md`, `docs/contracts/project-query-v1.md` no Slim.
- `governance/adrs/ADR-073.md`, `governance/governance-control.md`, `governance/protocolos/descontinuacao-governance-parar-2026-12-07.md` no asa-core.
- `scripts/register-time-block.ps1`, `scripts/pause-time-block.ps1`, `scripts/close-day.ps1`, `scripts/register-governance-close.ps1` no asa-core.
- `registry/projects/asa_core_slim/manifest.json`, `projects/asa-wcc/historico-status.json`, `projects/asa-wcc/dashboard.html` no asa-core.
