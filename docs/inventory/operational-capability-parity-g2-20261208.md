# G2 — Classificação formal da paridade operacional

**Data:** 08/12/2026
**Base:** inventário G1 aprovado (`2819d39`)
**Status:** CLASSIFICAÇÃO PRODUZIDA — aguardando aceite do G2
**Autoridade atual:** `asa-core`

## Regra de classificação

A classificação considera contrato, comportamento, persistência, validação,
idempotência e consumidores. A mera existência de uma classe, script ou tabela
não é suficiente para `PARIDADE`.

| Classificação | Tratamento neste gate |
|---|---|
| `PARIDADE` | Pode seguir para validação de ampliação de escopo. |
| `PARCIAL` | Exige adaptação ou delimitação antes de promoção. |
| `DIVERGENTE` | Exige decisão explícita sobre qual comportamento prevalece. |
| `AUSENTE` | Deve permanecer no `asa-core` ou entrar em backlog de implementação. |
| `PENDENTE_EVIDENCIA` | Não pode ser promovida nem descartada por inferência. |

## Matriz classificada

| ID | Capacidade | Classificação | Justificativa objetiva | Tratamento recomendado |
|---|---|---|---|---|
| P-01 | catálogo de projetos | `PARCIAL` | Slim possui catálogo relacional, mas aliases e autoridade ainda não foram comparados por campo. | comparar contrato e identidade |
| P-02 | inicialização/registro de projeto | `AUSENTE` | Há importação de catálogo, mas não foi identificado writer operacional equivalente. | manter no Core ou especificar writer |
| P-03 | consulta de projetos | `PARCIAL` | API e tela existem; equivalência de filtros e limites ainda não foi demonstrada. | executar cenários equivalentes |
| P-04 | status operacional | `PARCIAL` | Ambos persistem status, mas o conjunto de transições autorizadas não foi reconciliado. | mapear máquina de estados |
| P-05 | status administrativo | `PARCIAL` | `WAITING_REVIEW` existe nos dois contextos, mas o ciclo completo de revisão não foi comparado. | validar revisão e retorno |
| P-06 | histórico de status | `PARCIAL` | Estruturas existem, mas granularidade, ator e eventos não estão alinhados. | comparar eventos e recibos |
| P-07 | reclassificação humana | `PARCIAL` | Há scripts nos dois ambientes, porém faltam cenários equivalentes e autoridade definida. | validar evidência e efeitos |
| T-01 | registrar task | `PARCIAL` | Writer e repository existem no Slim; journal e autoridade ainda dependem do Core. | comparar fluxo completo |
| T-02 | atualizar task | `PARCIAL` | Campos editáveis e efeitos não foram comparados integralmente. | executar casos normais e erro |
| T-03 | alterar status da task | `PARCIAL` | Ambos possuem comando, mas guardas e relação com bloco aberto precisam de prova cruzada. | validar estados permitidos |
| T-04 | tasklist por projeto | `PARCIAL` | Slim possui tasklist relacional; Core mantém autoridade federada/global durante a transição. | definir sincronização incremental |
| T-05 | parent task/WBS | `PARCIAL` | Campos e FK existem no Slim; semântica e validações do Core não foram comparadas. | comparar hierarquia |
| T-06 | reconciliação de tasks | `PARCIAL` | Dry-run, replay e estado existem; rotina federada ainda não é equivalente. | formalizar rotina operacional |
| T-07 | quarentena | `PARCIAL` | Preservação e FK foram validadas, mas bloqueio de uso operacional precisa de cenário. | testar guardas de uso |
| B-01 | abrir bloco | `PARCIAL` | Writers existem nos dois lados; autoridade da sessão e efeitos de journal não foram comparados. | teste comportamental |
| B-02 | pausar bloco | `PARCIAL` | Implementações existem, mas fechamento, status e atualização da task precisam de evidência comum. | comparar transição |
| B-03 | retomar bloco | `PARCIAL` | Retomada de sessão e retomada de bloco não possuem fronteira comprovadamente igual. | separar contratos |
| B-04 | fechar bloco | `DIVERGENTE` | Core possui `close-day` composto; Slim possui writers unitários, sem comando composto equivalente identificado. | decidir composição do Slim |
| B-05 | suspender/reverter bloco | `PARCIAL` | Capacidades aparentam existir, mas sem contrato de histórico comum. | comparar reversibilidade |
| B-06 | continuidade temporal | `PARCIAL` | Validadores existem nos dois ambientes, com diagnósticos e ações possivelmente diferentes. | comparar findings |
| S-01 | sessão ativa | `PARCIAL` | Sessão existe nos dois lados, mas a fonte de autoridade e recuperação ainda não foram equiparadas. | cenário de retomada |
| S-02 | close-day | `AUSENTE` | Não há no Slim um comando único comprovadamente equivalente ao `close-day` do Core. | especificar ou manter no Core |
| S-03 | salvaguarda/retomada | `PARCIAL` | Slim possui componentes, mas não reproduz ainda o protocolo completo de governança. | comparar falhas e recuperação |
| A-01 | registrar apontamento | `PARCIAL` | Writer existe, mas contrato e journal do Core não foram comparados ponta a ponta. | teste de idempotência |
| A-02 | editar apontamento | `PARCIAL` | Implementações existem; equivalência de campos e efeitos não foi comprovada. | comparar payloads |
| A-03 | inativar apontamento | `PARCIAL` | Writer existe, mas reversibilidade e reflexos nas projeções precisam de prova. | cenário de inativação |
| A-04 | vincular task | `PARCIAL` | Slim possui FK e tabela associativa; Core mantém compatibilidades textuais/históricas. | definir fonte da relação |
| A-05 | converter em task | `DIVERGENTE` | Conversão é multi-alvo e seus efeitos não foram demonstrados como equivalentes. | validar ou manter no Core |
| G-01 | journal operacional | `PARCIAL` | Ambos possuem journal/recibos, mas estados de falha e recuperação não estão alinhados. | matriz de falhas |
| G-02 | dry-run | `PARCIAL` | Ambos suportam dry-run, porém contratos de pré-condição e saída diferem. | normalizar evidências |
| G-03 | replay/idempotência | `PARCIAL` | Há replay por operation ID, mas não uma prova comum para todas as capacidades. | testes por domínio |
| G-04 | backup/rollback | `PARCIAL` | Migração possui backup; rollback operacional contínuo ainda não foi demonstrado. | definir rollback assistido |
| G-05 | sincronização federada | `DIVERGENTE` | Core possui sync federado; Slim possui import/reconcile incremental, não um sincronizador equivalente. | definir direção e autoridade |
| X-01 | Kanban | `PARIDADE` no recorte validado | Gate de projeções e aceite visual aprovados para o recorte atual. | ampliar filtros depois |
| X-02 | Daily | `PARIDADE` no recorte validado | Query e contagens passaram no gate de projeções. | validar cenários adicionais |
| X-03 | KI Viewer | `PARIDADE` no recorte validado | Gate aprovou alinhamento da sessão e ausência de issues. | ampliar cobertura |
| X-04 | relatórios | `PARIDADE` no recorte validado | Totais e fontes passaram no gate de projeções. | comparar métricas avançadas |
| X-05 | consulta de governança | `PARCIAL` | Serviço existe no Slim, mas a equivalência com os painéis e fontes do Core não foi demonstrada. | inventariar consultas |

## Resultado do G2

| Resultado | Quantidade |
|---|---:|
| `PARIDADE` no recorte validado | 4 |
| `PARCIAL` | 29 |
| `DIVERGENTE` | 3 |
| `AUSENTE` | 2 |
| `PENDENTE_EVIDENCIA` | 0 |
| **Total** | **38** |

## Correção de contagem

O resumo anterior do G1 declarou 35 capacidades, mas a matriz detalhada contém
38 IDs: as capacidades de governança e projeções foram contabilizadas de forma
incompleta. O G1 deve ser corrigido antes de considerar o baseline documental
fechado.

## Bloqueios para promoção de autoridade

Os itens abaixo impedem, neste momento, a promoção geral do Slim:

- `B-04` — composição de fechamento/`close-day`;
- `S-02` — ausência de comando único equivalente ao `close-day`;
- `A-05` — conversão multi-alvo de apontamento;
- `G-05` — autoridade e direção do sync federado;
- todas as capacidades `PARCIAL` ainda críticas para operação.

## Próximo gate

O G2 pode ser aceito como classificação, mas não como autorização de
transferência. O próximo gate é o G3: validação comportamental dos cenários
críticos e confirmação das divergências classificadas.
