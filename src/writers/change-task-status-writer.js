const { validateChangeTaskStatusWriteCommand, buildStatusChange } = require('../contracts/writers/change-task-status');

class ChangeTaskStatusWriter {
  constructor({ store, repository, blocks }) { this.store = store; this.repository = repository; this.blocks = blocks; }

  execute(command) {
    const normalized = validateChangeTaskStatusWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const current = this.repository.get(normalized.task_id);
    if (!current) throw new Error('TASK_NOT_FOUND');
    const activeBlocks = this.blocks.list().filter((block) => block.task_id === normalized.task_id && block.status === 'EM_ANDAMENTO');
    if (normalized.status === 'EM_ANDAMENTO' && activeBlocks.length === 0) throw new Error('TASK_ACTIVE_BLOCK_REQUIRED');
    buildStatusChange(current, normalized.status, normalized.observacao);
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'change-task-status', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.update(normalized.task_id, { status: normalized.status, observacao: normalized.observacao });
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'change-task-status', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'change-task-status', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { ChangeTaskStatusWriter };
