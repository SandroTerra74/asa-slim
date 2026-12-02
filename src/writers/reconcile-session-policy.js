const POLICIES = {
  SESSION_NOT_FOUND: {
    decision: 'BLOCKED',
    action: 'RESTORE_SESSION_SOURCE',
    rationale: 'A sessão corrente não existe; nenhuma fonte pode ser escolhida automaticamente.'
  },
  ACTIVE_TASK_NOT_FOUND: {
    decision: 'BLOCKED',
    action: 'RECONCILE_TASK_SOURCE',
    rationale: 'A task indicada pela sessão não foi encontrada; não é seguro criar ou reatribuir uma task.'
  },
  SESSION_ACTIVE_TASK_WITHOUT_ACTIVE_BLOCK: {
    decision: 'BLOCKED',
    action: 'OPEN_OR_CLOSE_EXPLICITLY',
    rationale: 'Sessão ativa exige bloco da mesma task; abrir, pausar ou corrigir o bloco requer operação explícita.'
  },
  ACTIVE_BLOCK_TASK_MISMATCH: {
    decision: 'BLOCKED',
    action: 'REVIEW_ACTIVE_BLOCKS',
    rationale: 'Bloco ativo de outra task não pode ser reassociado ou encerrado automaticamente.'
  },
  SESSION_TASK_STATUS_MISMATCH: {
    decision: 'BLOCKED',
    action: 'CHANGE_TASK_STATUS_EXPLICITLY',
    rationale: 'O status da task deve ser alterado por seu writer próprio, após validação do bloco.'
  }
};

function classifyReconciliation(issues = []) {
  const uniqueIssues = [...new Set(issues)];
  if (!uniqueIssues.length) {
    return { decision: 'RECONCILED', auto_correction: false, required_actions: [], reasons: [] };
  }
  return {
    decision: 'BLOCKED',
    auto_correction: false,
    required_actions: uniqueIssues.map((issue) => POLICIES[issue] || {
      decision: 'BLOCKED', action: 'MANUAL_REVIEW', rationale: 'Código de divergência sem política registrada.'
    }),
    reasons: uniqueIssues
  };
}

module.exports = { classifyReconciliation, POLICIES };
