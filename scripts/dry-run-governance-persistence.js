const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const snapshotPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-governance-domain-simulation.json'));
const outputPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'governance-persistence-dry-run.json'));
const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
const findings = [];
const sourceRefs = [];
const groups = [
  ['governance_dependencies', snapshot.records?.dependencies?.dependencies || [], 'dependency_id'],
  ['governance_traceability_items', snapshot.records?.traceability?.items || [], 'ticket_id'],
  ['governance_traceability_actions', snapshot.records?.traceability?.actions || [], 'action_id'],
  ['governance_wave_bindings', snapshot.records?.wave_bindings?.wave_bindings || [], 'binding_id']
];

for (const [table, records, idField] of groups) {
  const ids = records.map((record) => record[idField]).filter(Boolean);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  sourceRefs.push({ table, source_count: records.length, target_count: records.length, id_field: idField, duplicate_ids: [...new Set(duplicates)] });
  if (ids.length !== records.length) findings.push({ code: 'SOURCE_ID_REQUIRED', table, id_field: idField });
  if (duplicates.length) findings.push({ code: 'DUPLICATE_SOURCE_ID', table, ids: [...new Set(duplicates)] });
  for (const record of records) {
    if (!record[idField]) continue;
    if (record.idempotency_key === '') findings.push({ code: 'EMPTY_IDEMPOTENCY_KEY', table, id: record[idField] });
  }
}

if (snapshot.status !== 'READY_FOR_CONTRACT') findings.push({ code: 'SNAPSHOT_NOT_READY', status: snapshot.status });
const report = {
  schema: 'asa-slim.governance-persistence-dry-run.v1',
  mode: 'READ_ONLY_DRY_RUN',
  operation_id: 'governance-persistence-20261202-001',
  writer: 'persist-governance-domain',
  persisted: false,
  status: findings.length ? 'REQUIRES_REVIEW' : 'READY_FOR_PERSISTENCE',
  source_snapshot: snapshotPath,
  target: 'asa-slim.sqlite',
  source_unchanged: true,
  findings,
  source_refs: sourceRefs,
  deferred_checks: ['cross_domain_task_references', 'wave_authority_reconciliation'],
  policy: { transaction: true, backup_required: true, rollback_required: true, replay_by_operation_id: true }
};
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, result: report.status, findings: findings.length, report: outputPath }));
