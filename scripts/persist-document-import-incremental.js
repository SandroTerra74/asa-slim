'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const sourceReport = path.join(root, 'reports', 'document-import-incremental-dry-run-asa_core_slim.json');
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-document-import-incremental-asa_core_slim-20261211-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-document-import-incremental-asa_core_slim.json');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const writeJson = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); };

async function main() {
  const dryRun = readJson(sourceReport);
  if (dryRun.persisted !== false || dryRun.summary.quarantine_blocked > 0) throw new Error('INCREMENTAL_DRY_RUN_NOT_ELIGIBLE');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) { fs.mkdirSync(path.dirname(backupPath), { recursive: true }); fs.copyFileSync(dataPath, backupPath); }
  const now = new Date().toISOString();
  const store = await new SqliteWasmStore().open();
  const prior = store.getJournal(operationId);
  if (prior?.status === 'COMMITTED' && prior.response_json) { store.close(); process.stdout.write(`${JSON.stringify({ status: 'REPLAY', operation_id: operationId, response: JSON.parse(prior.response_json) }, null, 2)}\n`); return; }
  const records = dryRun.planned_records.map((record) => ({ ...record, conversion_status: record.transport_class === 'Wiki' ? 'html' : 'source-preserved', task_ids: [], evidence_ids: [], decision_ids: [], source_projection: 'reports/document-projection-asa_core_slim.json', origem: 'asa-slim.document-import-incremental', content_imported: false, created_at: now, updated_at: now }));
  const response = { status: 'COMMITTED', operation_id: operationId, project_id: dryRun.project_id, imported: records.length, total_expected_after: dryRun.summary.unchanged_preserved + records.length, content_imported: 0, backup: fs.existsSync(backupPath) ? backupPath : null };
  try {
    store.withTransaction(() => {
      for (const record of records) store.upsertDocumentMetadata(record);
      store.saveJournal({ operation_id: operationId, writer: 'persist-document-import-incremental', status: 'COMMITTED', requested_by: 'local_operator', request_json: JSON.stringify({ sourceReport, project_id: dryRun.project_id }), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
    });
  } finally { store.close(); }
  const report = { schema: 'asa-slim.persist-document-import-incremental.v1', ...response, persisted: true, writes_to_asa_core: false, source_report: sourceReport, report_generated_at: new Date().toISOString() };
  writeJson(outputPath, report);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}
main().catch((error) => { console.error(error && (error.stack || error.message || String(error)) || 'UNKNOWN_PERSIST_INCREMENTAL_ERROR'); process.exitCode = 1; });
