const { validateUpdateTaskCommand, buildUpdatedTask } = require('../contracts/writers/update-task');

class UpdateTaskWriter {
  constructor({ store, repository }) { this.store = store; this.repository = repository; }

  execute(command) {
    const normalized = { ...validateUpdateTaskCommand({ ...command, mode: 'READ_ONLY_DRY_RUN' }), payload: command.payload };
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const current = this.repository.get(normalized.task_id);
    if (!current) throw new Error('TASK_NOT_FOUND');
    const candidate = buildUpdatedTask(current, normalized.payload);
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'update-task', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.update(normalized.task_id, candidate);
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'update-task', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'update-task', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { UpdateTaskWriter };
