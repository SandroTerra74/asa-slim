class GovernanceQueryService {
  constructor(store) { this.store = store; }
  list(table) {
    const result = this.store.db.exec(`SELECT * FROM ${table} ORDER BY id`);
    if (!result.length) return [];
    return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]])))
      .map((record) => {
        for (const field of ['evidence_paths', 'task_ids', 'ticket_ids', 'deliverables', 'acceptance_criteria']) {
          if (typeof record[field] === 'string') record[field] = JSON.parse(record[field]);
        }
        if (typeof record.blocking === 'number') record.blocking = Boolean(record.blocking);
        if (record.source_payload) delete record.source_payload;
        return record;
      });
  }
  query() {
    const dependencies = this.list('governance_dependencies');
    const items = this.list('governance_traceability_items');
    const actions = this.list('governance_traceability_actions');
    const waveBindings = this.list('governance_wave_bindings');
    return {
      projection_id: 'governance', generated_at: new Date().toISOString(), persisted: true, status: 'PERSISTED',
      summary: { dependencies: dependencies.length, traceability_items: items.length, traceability_actions: actions.length, wave_bindings: waveBindings.length },
      records: { dependencies: { dependencies }, traceability: { items, actions }, wave_bindings: { wave_bindings: waveBindings } },
      source_refs: ['governance_dependencies', 'governance_traceability_items', 'governance_traceability_actions', 'governance_wave_bindings'],
      diagnostics: { storage: 'sqlite-wasm', read_only: true, source_payload_hidden: true }
    };
  }
}
module.exports = { GovernanceQueryService };
