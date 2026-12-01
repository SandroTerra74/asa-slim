const { validateRegisterApontamentoCommand } = require('../contracts/writers/register-apontamento');

class RegisterApontamentoWriter {
  constructor({ store, repository }) { this.store = store; this.repository = repository; }

  execute(command) {
    const normalized = validateRegisterApontamentoCommand(command);
    const prior = this.store.getJournal(normalized.operation_id);
    if (prior) {
      if (prior.status === 'COMMITTED' && prior.response_json) return { status: 'REPLAY', operation_id: normalized.operation_id, item: JSON.parse(prior.response_json).item, journal: prior };
      throw new Error('OPERATION_PREVIOUSLY_FAILED');
    }
    const now = new Date().toISOString();
    this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-apontamento', status: 'RECEIVED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: null, created_at: now, updated_at: now });
    try {
      const item = this.repository.create({ ...normalized.payload, origem: 'writer:register-apontamento' });
      const response = { item };
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-apontamento', status: 'COMMITTED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
      return { status: 'COMMITTED', operation_id: normalized.operation_id, ...response };
    } catch (error) {
      this.store.saveJournal({ operation_id: normalized.operation_id, writer: 'register-apontamento', status: 'FAILED', requested_by: normalized.requested_by, request_json: JSON.stringify(normalized), response_json: JSON.stringify({ error: error.message }), created_at: now, updated_at: new Date().toISOString() });
      throw error;
    }
  }
}

module.exports = { RegisterApontamentoWriter };
