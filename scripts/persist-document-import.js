'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'document-import-dry-run-asa_core_slim.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-document-import-asa_core_slim-20261211-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-document-import-asa_core_slim.json');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const writeJson = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); };

async function main() {
  const dryRun = readJson(sourceReport);
  if (dryRun.persisted !== false) throw new Error('SOURCE_REPORT_NOT_DRY_RUN');
  if (dryRun.summary.blocked_by_quarantine > 0) throw new Error('QUARANTINE_BLOCKS_DOCUMENT_IMPORT');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) {
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.copyFileSync(dataPath, backupPath);
  }
  const now = new Date().toISOString();
  const store = await new SqliteWasmStore().open();
  const prior = store.getJournal(operationId);
  if (prior?.status === 'COMMITTED' && prior.response_json) {
    store.close();
    process.stdout.write(`${JSON.stringify({ status: 'REPLAY', operation_id: operationId, response: JSON.parse(prior.response_json) }, null, 2)}\n`);
    return;
  }
  const records = dryRun.planned_records.map((record) => ({
    ...record,
    source_projection: dryRun.source_projection,
    evidence_ids: [],
    decision_ids: [],
    conversion_status: record.transport_class === 'Wiki' ? 'html' : 'source-preserved',
    origem: 'asa-slim.document-import-pilot',
    created_at: now,
    updated_at: now
  }));
  const response = { status: 'COMMITTED', operation_id: operationId, project_id: dryRun.project_id, imported: records.length, content_imported: 0, backup: fs.existsSync(backupPath) ? backupPath : null };
  try {
    store.withTransaction(() => {
      for (const record of records) store.upsertDocumentMetadata(record);
      store.saveJournal({ operation_id: operationId, writer: 'persist-document-import', status: 'COMMITTED', requested_by: 'local_operator', request_json: JSON.stringify({ sourceReport, project_id: dryRun.project_id }), response_json: JSON.stringify(response), created_at: now, updated_at: new Date().toISOString() });
    });
  } finally {
    store.close();
  }
  const report = { schema: 'asa-slim.persist-document-import.v1', ...response, persisted: true, writes_to_asa_core: false, source_report: sourceReport, report_generated_at: new Date().toISOString() };
  writeJson(outputPath, report);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
