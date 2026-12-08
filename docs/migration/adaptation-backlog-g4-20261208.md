# G4 — Backlog de adaptação para a migração operacional

**Data:** 08/12/2026
**Base:** G2 e G3 aprovados
**Status:** PROPOSTA DE EXECUÇÃO
**Objetivo:** converter divergências de paridade em entregas delimitadas, com
critério de aceite próprio.

## 1. Regras do backlog

- nenhuma implementação será iniciada apenas porque uma capacidade existe no
  Core;
- cada item possui domínio, executor, functions, persistência e aceite;
- o Core permanece fonte operacional durante a construção;
- itens de baixa prioridade não podem bloquear os domínios críticos;
- não haverá cópia direta do `sync-federated-tasklists`.

## 2. Ondas de adaptação

### Fundação transversal — antes da Onda A

| ID | Item | Ação | Prioridade | Aceite |
|---|---|---|---|---|
| G4-F00 | executor kernel | contexto, preflight, receipt, replay, journal e fronteira transacional | alta | sucesso, falha parcial e replay |

### Onda A — núcleo operacional

| ID | Item | Origem | Ação | Prioridade | Aceite |
|---|---|---|---|---|---|
| G4-A01 | `project:init` | P-02 `AUSENTE` | criar `ProjectInitExecutor` e scaffold transacional | alta | projeto novo, replay e conflito |
| G4-A02 | `governance:close_day` | B-04/S-02 | criar executor composto sobre writers unitários | alta | bloco, sessão, journal e replay |
| G4-A03 | reconciliação final de task | T-04/T-06 | consolidar adapters, snapshot e reconciliation engine | alta | match, replay, mismatch e quarentena |
| G4-A04 | sincronização incremental | G-05 | separar ingestão, reconciliação, carga e projeção | alta | receipt e zero sobrescrita silenciosa |
| G4-A05 | contrato de sessão | S-01/S-03 | definir autoridade, retomada e recuperação | alta | retomada e falha parcial |

### Onda B — apontamentos e coordenação

| ID | Item | Origem | Ação | Prioridade | Aceite |
|---|---|---|---|---|---|
| G4-B01 | `note:convert` | A-05 `DIVERGENTE` | criar executor multiobjeto | alta | task, vínculo, nota, journal e replay |
| G4-B02 | vínculos de apontamento | A-04 | tornar `apontamento_tasks` relação operacional | média | vínculo simples, múltiplo e consulta |
| G4-B03 | Blackboard | escopo-alvo G3 | modelar tickets, edição e dispatch | alta | ticket lifecycle e rastreabilidade |
| G4-B04 | dispatch de ticket | Blackboard | substituir envelope por executor real | alta | dispatch autorizado e replay |

### Onda C — planejamento e apresentação

| ID | Item | Origem | Ação | Prioridade | Aceite |
|---|---|---|---|---|---|
| G4-C01 | Dashboard unificado | escopo-alvo G3 | compor projeções, status e alertas | média | navegação e contagens coerentes |
| G4-C02 | Planner | escopo-alvo G3 | criar domínio de planos e referências | média | plano válido e task references |
| G4-C03 | notificações | escopo-alvo G3 | criar domínio administrativo derivado | média | criação, leitura e alerta |
| G4-C04 | governança visual | G-01/G-02 | expor journal, gates e receipts | média | consulta read-only auditável |

### Onda D — capacidades auxiliares

| ID | Item | Origem | Ação | Prioridade | Aceite |
|---|---|---|---|---|---|
| G4-D01 | documentos | escopo-alvo G3 | definir writer contextual | baixa/média | documento e auditoria |
| G4-D02 | diagnósticos | G-02/X-05 | migrar queries de diagnóstico e rastreabilidade | média | relatório reproduzível |
| G4-D03 | rollback operacional | G-04 | definir restauração por receipt | alta | interrupção e retomada |
| G4-D04 | matriz de writers | G1/G3 | completar todos os painéis e ações | alta | nenhum writer sem proprietário |

## 3. Dependências

```text
G4-F00 -> G4-A01 -> G4-A05 -> G4-A02
G4-F00 -> G4-A03 -> G4-A04 -> G4-D03
G4-A03 -> G4-A04 -> G4-D03
G4-A05 -> G4-A02
G4-A01 -> G4-B03 -> G4-B04
G4-B01 -> G4-B02
G4-A01 + G4-A02 + G4-A03 -> G4-C01
G4-A03 -> G4-C02
```

O Dashboard não deve ser implementado como primeiro item: ele depende de
projeções e domínios estáveis.

### Ordem recomendada de execução

1. `G4-F00` — fundação transversal de executores e receipts;
2. `G4-A01` — `project:init`;
3. `G4-A05` — contrato de sessão;
4. `G4-A02` — `governance:close_day`;
5. `G4-A03` — reconciliação final de tasks;
6. `G4-A04` — sincronização incremental;
7. `G4-B01` — `note:convert`;
8. `G4-B03`/`G4-B04` — Blackboard e dispatch;
9. `G4-C01` — Dashboard unificado.

A ordem textual das tabelas não deve prevalecer sobre essas dependências.

## 4. Itens fora do primeiro ciclo de implementação

Permanecem fora do primeiro ciclo, sem serem descartados:

- atualização contextual de documentos;
- integrações auxiliares do WCC/Organizer;
- automações de notificação avançadas;
- métricas analíticas que não sejam necessárias ao cutover;
- melhorias visuais sem efeito operacional.

## 5. Critério de seleção para implementação

Antes de iniciar cada item:

1. contrato de entrada e saída aprovado;
2. autoridade e fonte definidas;
3. functions e repositories identificados;
4. cenário de replay definido;
5. rollback ou descarte definido;
6. teste read-only ou dry-run disponível.

## 6. Gate G4

O G4 estará pronto para aceite quando:

- cada divergência G2 tiver ação ou decisão explícita;
- as dependências estiverem ordenadas;
- as ondas A–D estiverem delimitadas;
- nenhum item crítico depender de escopo implícito;
- o primeiro item de implementação estiver escolhido explicitamente.

Este documento organiza o backlog. Ele não autoriza a implementação de todos os
itens simultaneamente.
