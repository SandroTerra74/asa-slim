const { validateRegisterTaskWriteCommand } = require('../contracts/writers/register-task');

class RegisterTaskWriter {
  constructor({ store, repository }) { this.store = store; this.repository = repository; }

  execute(command) {
    const normalized = validateRegisterTaskWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    if (this.repository.get(normalized.task.id)) throw new Error('TASK_ID_ALREADY_EXISTS');
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-task', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.create(normalized.task);
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-task', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-task', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { RegisterTaskWriter };
