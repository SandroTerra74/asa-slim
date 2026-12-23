const fs = require('node:fs');
const path = require('node:path');

class ListenerProjection {
  constructor(sourcePath = path.resolve(__dirname, '../../../reports/listener-diagnostic-projection.json')) {
    this.sourcePath = sourcePath;
  }

  query() {
    const envelope = JSON.parse(fs.readFileSync(this.sourcePath, 'utf8'));
    if (envelope.contract !== 'listener-diagnostic/v1') throw new Error('LISTENER_CONTRACT_INVALID');
    if (envelope.read_only !== true || !Array.isArray(envelope.writes) || envelope.writes.length !== 0) throw new Error('LISTENER_PROJECTION_NOT_READ_ONLY');
    const observedAt = Date.parse(envelope.observed_at);
    const ageSeconds = Number.isFinite(observedAt) ? Math.max(0, Math.floor((Date.now() - observedAt) / 1000)) : null;
    return {
      projection_id: 'listener-diagnostic',
      generated_at: envelope.observed_at,
      read_only: true,
      writes: [],
      source_refs: ['asa-core.listener-diagnostic', this.sourcePath.replace(/\\/g, '/')],
      freshness: { max_age_seconds: 300, age_seconds: ageSeconds, fresh: ageSeconds === null ? false : ageSeconds <= 300 },
      item: envelope
    };
  }
}

module.exports = { ListenerProjection };
