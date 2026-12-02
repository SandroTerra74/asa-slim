const fs = require('node:fs');
const path = require('node:path');

class GovernanceQueryService {
  constructor(snapshotPath = path.resolve(__dirname, '../../reports/import-governance-domain-simulation.json')) { this.snapshotPath = snapshotPath; }
  query() {
    const snapshot = JSON.parse(fs.readFileSync(this.snapshotPath, 'utf8').replace(/^\uFEFF/, ''));
    return { projection_id: 'governance', generated_at: new Date().toISOString(), persisted: false, status: snapshot.status, summary: snapshot.summary, records: snapshot.records || {}, source_refs: snapshot.source_refs, diagnostics: { snapshot_path: this.snapshotPath, read_only: true } };
  }
}
module.exports = { GovernanceQueryService };
