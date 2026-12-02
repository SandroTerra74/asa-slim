const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-governance-domain-simulation.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'governance-persistence-20261202-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'persist-governance-domain.json'));
const origin = 'asa-core.registry.core_governance';
function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function json(value) { return JSON.stringify(value ?? []); }
function insert(db, sql, values) { const statement = db.prepare(sql); statement.run(values.map((value) => value === undefined ? null : value)); statement.free(); }

async function main() {
  const report = readJson(sourceReport);
  if (report.status !== 'READY_FOR_CONTRACT') throw new Error('SOURCE_SNAPSHOT_NOT_READY');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) { fs.mkdirSync(path.dirname(backupPath), { recursive: true }); fs.copyFileSync(dataPath, backupPath); }
  const store = await new SqliteWasmStore().open();
  const prior = store.getJournal(operationId);
  if (prior?.status === 'COMMITTED') {
    store.close();
    const replay = { schema: 'asa-slim.persist-governance-domain.v1', operation_id: operationId, mode: 'CONTROLLED_PERSISTENCE', status: 'REPLAY', persisted: false, source_report: sourceReport, target: dataPath, journal: prior };
    writeJson(outputPath, replay);
    console.log(JSON.stringify({ status: 'REPLAY', operation_id: operationId, report: outputPath }));
    return;
  }
  const snapshotRef = path.basename(sourceReport);
  const results = [];
  const db = store.db;
  try {
    db.run('BEGIN');
    for (const record of report.records.dependencies.dependencies) {
      insert(db, `INSERT OR IGNORE INTO governance_dependencies (id, id_origem, origem, snapshot_ref, source_ref, target_ref, dependency_type, status, scope, wave_context_source, wave_context_target, valid_from, valid_to, transition_reason, idempotency_key, source_event_id, created_at, updated_at, evidence_paths, source_payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [record.dependency_id, record.dependency_id, origin, snapshotRef, record.source_ref, record.target_ref, record.dependency_type, record.status, record.scope, record.wave_context_source, record.wave_context_target, record.valid_from, record.valid_to, record.transition_reason, record.idempotency_key, record.source_event_id, record.created_at, record.updated_at, json(record.evidence_paths), json(record)]);
      results.push({ table: 'governance_dependencies', id: record.dependency_id });
    }
    for (const record of report.records.traceability.items) {
      insert(db, `INSERT OR IGNORE INTO governance_traceability_items (id, id_origem, origem, snapshot_ref, ticket_id, summary, wbs_id, blocking, status, analysis_status, analysis_note, last_reviewed_at, task_ids, evidence_paths, source_payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [record.ticket_id, record.ticket_id, origin, snapshotRef, record.ticket_id, record.summary, record.wbs_id, record.blocking ? 1 : 0, record.status, record.analysis_status, record.analysis_note, record.last_reviewed_at, json(record.task_ids), json(record.evidence_paths), json(record)]);
      results.push({ table: 'governance_traceability_items', id: record.ticket_id });
    }
    for (const record of report.records.traceability.actions) {
      insert(db, `INSERT OR IGNORE INTO governance_traceability_actions (id, id_origem, origem, snapshot_ref, action_id, title, parent_wbs_id, status, objective, task_ids, ticket_ids, deliverables, acceptance_criteria, source_payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [record.action_id, record.action_id, origin, snapshotRef, record.action_id, record.title, record.parent_wbs_id, record.status, record.objective, json(record.task_ids), json(record.ticket_ids), json(record.deliverables), json(record.acceptance_criteria), json(record)]);
      results.push({ table: 'governance_traceability_actions', id: record.action_id });
    }
    for (const record of report.records.wave_bindings.wave_bindings) {
      insert(db, `INSERT OR IGNORE INTO governance_wave_bindings (id, id_origem, origem, snapshot_ref, binding_id, task_id, wave_id, status, relation_type, scope, valid_from, valid_to, transition_reason, idempotency_key, source_event_id, created_at, updated_at, evidence_paths, source_payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [record.binding_id, record.binding_id, origin, snapshotRef, record.binding_id, record.task_id, record.wave_id, record.status, record.relation_type, record.scope, record.valid_from, record.valid_to, record.transition_reason, record.idempotency_key, record.source_event_id, record.created_at, record.updated_at, json(record.evidence_paths), json(record)]);
      results.push({ table: 'governance_wave_bindings', id: record.binding_id });
    }
    db.run('COMMIT');
    const now = new Date().toISOString();
    store.saveJournal({ operation_id: operationId, writer: 'persist-governance-domain', status: 'COMMITTED', requested_by: 'operator-local', request_json: JSON.stringify({ source_report: sourceReport }), response_json: JSON.stringify({ count: results.length }), created_at: now, updated_at: now });
  } catch (error) {
    try { db.run('ROLLBACK'); } catch {}
    store.close();
    throw error;
  }
  const counts = Object.fromEntries(results.reduce((map, result) => map.set(result.table, (map.get(result.table) || 0) + 1), new Map()));
  store.close();
  const output = { schema: 'asa-slim.persist-governance-domain.v1', operation_id: operationId, mode: 'CONTROLLED_PERSISTENCE', status: 'COMMITTED', persisted: true, source_report: sourceReport, target: dataPath, writes_to_asa_core: false, backup: fs.existsSync(backupPath) ? backupPath : null, summary: { source_count: results.length, committed_count: results.length, replay_count: 0, counts }, results, generated_at: new Date().toISOString() };
  writeJson(outputPath, output);
  console.log(JSON.stringify({ status: output.status, operation_id: operationId, summary: output.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
