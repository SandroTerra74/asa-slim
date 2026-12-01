const { validatePauseTimeBlockWriteCommand, buildPausedBlock } = require('../contracts/writers/pause-time-block');

class PauseTimeBlockWriter {
  constructor({ store, repository }) { this.store = store; this.repository = repository; }

  execute(command) {
    const normalized = validatePauseTimeBlockWriteCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, ...JSON.parse(prior.response_json), journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const current = this.repository.get(normalized.block_id);
    if (!current) throw new Error('TIME_BLOCK_NOT_FOUND');
    const candidate = buildPausedBlock(current, normalized.evento_em, normalized.observacao);
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'pause-time-block', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.pause(normalized.block_id, { fim: candidate.fim, duracao_horas: candidate.duracao_horas, observacao: candidate.observacao });
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'pause-time-block', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'pause-time-block', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { PauseTimeBlockWriter };
