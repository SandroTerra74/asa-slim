# Contrato do executor `retomar:task` v1

**Data:** 09/12/2026  
**Estado:** proposta executável para o próximo gate  
**Task:** `20261201001`  
**Não implementa:** writer, migração ou transferência de autoridade.

## 1. Finalidade

Coordenar a retomada operacional de uma task elegível, abrindo um novo bloco de tempo e alinhando sessão, task, continuidade, journal e projeções como uma única operação idempotente.

## 2. Entrada

```json
{
  "operation_id": "RETOMAR-TASK-20261209-001",
  "task_id": "20261201001",
  "inicio": "2026-12-09T16:00:00-03:00",
  "observacao": "Retomada após leitura da salvaguarda.",
  "requested_by": "operator-local",
  "mode": "WRITE"
}
```

Campos obrigatórios: `operation_id`, `task_id`, `inicio`, `mode`. `mode` deve ser `READ_ONLY_DRY_RUN` no preview e `WRITE` somente no executor persistente.

## 3. Preflight obrigatório

1. Validar formato e unicidade do `operation_id`.
2. Localizar a task na tasklist autoritativa do projeto.
3. Aceitar somente task `PAUSADO`, `PAUSADA` ou `PLANEJADO` elegível.
4. Exigir continuidade/salvaguarda quando a task estiver pausada.
5. Confirmar que não existe bloco `EM_ANDAMENTO`.
6. Confirmar que o bloco anterior, se informado, pertence à task e ao projeto.
7. Ler `SESSION-CURRENT` e validar invariantes de sessão.
8. Capturar fingerprint dos objetos que serão alterados.

## 4. Plano de mutação

```text
1. criar journal RECEIVED/PRE_MUTATION
2. criar novo time_block com novo ID
3. atualizar status da task para EM_ANDAMENTO
4. atualizar continuidade e preservar resumo_anterior
5. atualizar SESSION-CURRENT para ATIVO/task_ativa
6. registrar evento de governança
7. reconstruir projeções
8. registrar COMMITTED_SYNC_PENDING
9. executar sync
10. registrar RECONCILED
```

O bloco anterior não é reaberto nem alterado. A retomada sempre cria um novo bloco, mantendo a cadeia histórica.

## 5. Saída de sucesso

```json
{
  "status": "COMMITTED",
  "operation_id": "RETOMAR-TASK-20261209-001",
  "task_id": "20261201001",
  "block_id": "TT-20261209-001",
  "session_id": "SESSION-CURRENT",
  "sync_status": "RECONCILED"
}
```

Repetição do mesmo `operation_id` após commit deve retornar `REPLAY`, sem abrir outro bloco.

## 6. Falhas e limites

| Código | Condição | Tratamento |
|---|---|---|
| `TASK_NOT_FOUND` | task ausente na fonte autoritativa | bloquear sem mutação |
| `TASK_NOT_ELIGIBLE` | task concluída ou inválida para retomada | bloquear sem mutação |
| `SALVAGE_REQUIRED` | task pausada sem continuidade | bloquear e solicitar salvaguarda |
| `ACTIVE_BLOCK_EXISTS` | já existe bloco aberto | bloquear sem mutação |
| `TASK_PROJECT_MISMATCH` | bloco/task pertencem a projetos diferentes | bloquear e reconciliar |
| `SESSION_ALIGNMENT_BLOCKED` | invariantes da sessão violados | bloquear e não escolher fonte vencedora |
| `WRITE_PARTIAL_FAILURE` | falha após uma ou mais escritas | journal, hashes e recuperação obrigatórios |
| `SYNC_PENDING` | persistência concluída, sync não concluído | manter recibo replayável; não duplicar mutação |

Falha parcial não autoriza autocorreção. O executor deve preservar backup, journal, hashes, mudanças efetivas e erro original.

## 7. Compatibilidade com writers existentes

Os writers isolados de `resume-time-block`, `register-time-block`, `change-task-status` e `save-session` podem ser funções internas, mas não devem ser expostos como se cada um representasse a retomada completa. O executor é responsável pela coordenação e pelo recibo único.

## Substituição de contexto anterior

Quando não houver bloco ativo e `session.task_ativa` apontar para uma task anterior em `PLANEJADO`, `PAUSADO` ou `SUSPENSO`, o executor poderá substituir o contexto pela task selecionada. A situação será registrada como `SESSION_TASK_CONTEXT_REPLACED`.

Se a task apontada pela sessão anterior estiver `EM_ANDAMENTO`, ou se houver qualquer bloco ativo, a divergência continuará bloqueando a operação.
