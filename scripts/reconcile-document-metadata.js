'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { reconcile } = require('../src/document-metadata/reconcile');

const root = path.resolve(__dirname, '..');
const projectionPath = path.join(root, 'reports', 'document-projection-asa_core_slim.json');
const outputPath = path.join(root, 'reports', 'document-metadata-reconciliation-asa_core_slim.json');
const projection = JSON.parse(fs.readFileSync(projectionPath, 'utf8'));

async function main() {
  const store = await new SqliteWasmStore({ persistOnOpen: false }).open();
  const target = store.listDocumentMetadata(projection.project_id);
  const results = reconcile(projection.documents, target);
  store.close();
  const counts = results.reduce((acc, item) => { acc[item.classification] = (acc[item.classification] || 0) + 1; return acc; }, {});
  const report = { schema: 'asa-slim.document-metadata-reconciliation', mode: 'READ_ONLY_DRY_RUN', project_id: projection.project_id, persisted: false, writes: [], counts, results, generated_at: new Date().toISOString() };
  fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify({ schema: report.schema, persisted: false, counts, output: outputPath }, null, 2)}\n`);
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
