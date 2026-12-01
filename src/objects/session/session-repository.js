const { validateSession } = require('../../contracts/session');

class SessionRepository {
  constructor(store) { this.store = store; }

  save(input) {
    const session = {
      id: 'SESSION-CURRENT',
      id_origem: input.id_origem ?? 'asa-core.registry.session-state',
      schema_version: input.schema_version,
      timestamp: input.timestamp,
      estado: input.estado,
      resumo: input.resumo,
      pendencias: input.pendencias || [],
      task_ativa: String(input.task_ativa),
      snapshot: input.snapshot,
      encoding: input.encoding ?? null,
      origem: input.origem || 'api'
    };
    validateSession(session);
    return this.store.saveSession(session);
  }

  getCurrent() { return this.store.getSession('SESSION-CURRENT'); }
}

module.exports = { SessionRepository };
