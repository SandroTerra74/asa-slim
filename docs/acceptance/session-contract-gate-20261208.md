# Gate F2 — contrato de alinhamento da sessão — 08/12/2026

## Resultado

O Slim agora separa divergências bloqueantes de observações de contexto na reconciliação da sessão.

### Regra promovida

`session.estado = ATIVO` e `session.task_ativa` representam contexto retomado. Essa combinação não prova que exista bloco aberto. Portanto, uma sessão ativa sem bloco é válida e retorna:

- `status: RECONCILED`;
- `issues: []`;
- `observations: [SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK]`;
- nenhuma autocorreção.

### Situações bloqueantes

- sessão inexistente;
- task apontada inexistente;
- mais de um bloco aberto;
- bloco aberto pertencente a task diferente da task em foco;
- bloco aberto com task que não está `EM_ANDAMENTO`.

## Alterações

- `src/contracts/session-alignment.js` concentra os invariantes de alinhamento;
- `reconcile-session-dry-run` passa a consumir esse contrato;
- `reconcile-session-policy` registra a sessão ativa sem bloco como observação, sem correção automática;
- `scripts/smoke-session-contract.js` cobre sessão sem bloco, bloco alinhado, múltiplos blocos e bloco divergente;
- o smoke geral foi atualizado para a regra promovida.

## Verificação

```text
npm run smoke:session-contract  OK
npm run smoke                  OK
node --check                   OK
```

## Limite conhecido antes do `governance:close_day`

A tabela `sessions` ainda declara `task_ativa` como `NOT NULL`, enquanto o contrato observado de fechamento diário limpa esse ponteiro. Isso não foi mascarado neste gate: a alteração de DDL/migração para permitir sessão consolidada sem task será tratada no contrato do `close_day`, antes de qualquer writer composto.
