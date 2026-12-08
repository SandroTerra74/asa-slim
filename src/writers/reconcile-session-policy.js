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
  SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK: {
    decision: 'OBSERVED',
    action: 'NO_AUTO_CORRECTION',
    rationale: 'Sessão ativa sem bloco aberto é válida; o ponteiro de task representa contexto e não prova de execução temporal.'
  },
  MULTIPLE_ACTIVE_BLOCKS: {
    decision: 'BLOCKED',
    action: 'REVIEW_ACTIVE_BLOCKS',
    rationale: 'Mais de um bloco aberto viola a unicidade operacional e não pode ser corrigido automaticamente.'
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

function classifyReconciliation(issues = [], observations = []) {
  const uniqueIssues = [...new Set(issues)];
  const uniqueObservations = [...new Set(observations)];
  if (!uniqueIssues.length) {
    return { decision: 'RECONCILED', auto_correction: false, required_actions: [], reasons: [], observations: uniqueObservations, observation_policies: uniqueObservations.map((observation) => POLICIES[observation] || { decision: 'OBSERVED', action: 'NO_AUTO_CORRECTION' }) };
  }
  return {
    decision: 'BLOCKED',
    auto_correction: false,
    required_actions: uniqueIssues.map((issue) => POLICIES[issue] || {
      decision: 'BLOCKED', action: 'MANUAL_REVIEW', rationale: 'Código de divergência sem política registrada.'
    }),
    reasons: uniqueIssues,
    observations: uniqueObservations,
    observation_policies: uniqueObservations.map((observation) => POLICIES[observation] || { decision: 'OBSERVED', action: 'NO_AUTO_CORRECTION' })
  };
}

module.exports = { classifyReconciliation, POLICIES };
