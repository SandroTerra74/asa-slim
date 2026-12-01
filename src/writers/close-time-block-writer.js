const { validateCloseTimeBlockWriteCommand, buildClosedBlock } = require('../contracts/writers/close-time-block');

class CloseTimeBlockWriter {
  constructor({ store, repository }) { this.store = store; this.repository = repository; }

  execute(command) {
    const normalized = validateCloseTimeBlockWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const current = this.repository.get(normalized.block_id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const candidate = buildClosedBlock(current, normalized.evento_em, normalized.observacao);
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'close-time-block', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.close(normalized.block_id, { fim: candidate.fim, duracao_horas: candidate.duracao_horas, observacao: candidate.observacao });
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'close-time-block', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'close-time-block', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { CloseTimeBlockWriter };
