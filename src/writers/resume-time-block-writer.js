const { validateResumeTimeBlockWriteCommand, buildResumedBlock } = require('../contracts/writers/resume-time-block');

class ResumeTimeBlockWriter {
  constructor({ store, repository, tasks }) { this.store = store; this.repository = repository; this.tasks = tasks; }

  nextId() {
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `TT-${day}-`;
    const used = this.repository.list().map((block) => block.id).filter((id) => String(id).startsWith(prefix)).map((id) => Number(String(id).slice(prefix.length))).filter(Number.isFinite);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
  }

  execute(command) {
    const normalized = validateResumeTimeBlockWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const source = this.repository.get(normalized.block_id);
    if (!source) throw new Error('TIME_BLOCK_NOT_FOUND');
    const task = this.tasks.get(source.task_id);
    if (!task) throw new Error('TASK_NOT_FOUND');
    if (task.projeto !== source.projeto) throw new Error('TASK_PROJECT_MISMATCH');
    const block = buildResumedBlock(source, normalized.inicio, this.nextId(), normalized.observacao);
    if (this.repository.get(block.id)) throw new Error('TIME_BLOCK_ID_ALREADY_EXISTS');
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'resume-time-block', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify({ ...normalized, block }), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.create(block);
      const response = { source_block: source, item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'resume-time-block', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify({ ...normalized, block }), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'resume-time-block', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify({ ...normalized, block }), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { ResumeTimeBlockWriter };
