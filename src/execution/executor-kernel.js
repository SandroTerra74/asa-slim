const EXECUTION_STATES = Object.freeze({
  RECEIVED: 'RECEIVED',
  COMMITTED: 'COMMITTED',
  FAILED: 'FAILED',
  REPLAY: 'REPLAY'
});

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field.toUpperCase()}_REQUIRED`);
  return value.trim();
}

function buildExecutorContext(input = {}) {
  const operation_id = requiredText(String(input.operation_id || ''), 'operation_id');
  if (operation_id.length > 120) throw new Error('OPERATION_ID_INVALID');
  return {
    operation_id,
    requested_by: requiredText(String(input.requested_by || 'operator-local'), 'requested_by'),
    command: requiredText(String(input.command || ''), 'command'),
    requested_at: input.requested_at || new Date().toISOString(),
    metadata: input.metadata || {}
  };
}

function parseResponse(journal) {
  if (!journal || !journal.response_json) return null;
  try { return JSON.parse(journal.response_json); } catch { return null; }
}

function executeComposite({ store, context, preflight = () => ({ ok: true }), execute }) {
  if (!store || typeof store.getJournal !== 'function' || typeof store.withTransaction !== 'function') throw new Error('EXECUTOR_STORE_CONTRACT_REQUIRED');
  if (typeof execute !== 'function') throw new Error('EXECUTOR_EXECUTE_REQUIRED');
  const prior = store.getJournal(context.operation_id);
  if (prior) {
    if (prior.status === EXECUTION_STATES.COMMITTED) return { status: EXECUTION_STATES.REPLAY, operation_id: context.operation_id, result: parseResponse(prior), journal: prior };
    if (prior.status === EXECUTION_STATES.RECEIVED) throw new Error('OPERATION_IN_PROGRESS');
    if (prior.status === EXECUTION_STATES.FAILED) throw new Error('OPERATION_PREVIOUSLY_FAILED');
  }
  const now = new Date().toISOString();
  const request = JSON.stringify(context);
  const received = { operation_id: context.operation_id, writer: context.command, status: EXECUTION_STATES.RECEIVED, requested_by: context.requested_by, request_json: request, response_json: null, created_at: now, updated_at: now };
  store.saveJournal(received);
  try {
    const check = preflight();
    if (check && check.ok === false) throw new Error(check.error || 'EXECUTOR_PREFLIGHT_FAILED');
    let result;
    store.withTransaction(() => {
      result = execute(check);
      const response = { operation_id: context.operation_id, command: context.command, result, preflight: check };
      store.saveJournal({ ...received, status: EXECUTION_STATES.COMMITTED, response_json: JSON.stringify(response), updated_at: new Date().toISOString() });
    });
    return { status: EXECUTION_STATES.COMMITTED, operation_id: context.operation_id, result, preflight: check };
  } catch (error) {
    store.saveJournal({ ...received, status: EXECUTION_STATES.FAILED, response_json: JSON.stringify({ error: error.message }), updated_at: new Date().toISOString() });
    throw error;
  }
}

module.exports = { EXECUTION_STATES, buildExecutorContext, executeComposite };
