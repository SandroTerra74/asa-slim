const { validateSaveSessionWriteCommand } = require('../contracts/writers/save-session');

class SaveSessionWriter {
  constructor({ store, repository, tasks }) { this.store = store; this.repository = repository; this.tasks = tasks; }

  execute(command) {
    const normalized = validateSaveSessionWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const task = this.tasks.get(normalized.session.task_ativa);
    if (!task) throw new Error('TASK_NOT_FOUND');
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'save-session', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.save(normalized.session);
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'save-session', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'save-session', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { SaveSessionWriter };
