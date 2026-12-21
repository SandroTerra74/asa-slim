'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const projection = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'document-projection-asa_core_slim.json'), 'utf8'));
const reconciliation = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'document-metadata-reconciliation-asa_core_slim.json'), 'utf8'));
const newIds = new Set(reconciliation.results.filter((item) => item.classification === 'NEW_SOURCE').map((item) => item.document_id));
const planned = projection.documents.filter((document) => newIds.has(document.document_id)).map((document) => ({
  operation: 'CREATE_DOCUMENT_METADATA',
  document_id: document.document_id,
  project_id: document.relations.project_id,
  relative_path: document.relative_path,
  source_hash: document.source_hash,
  status: document.status,
  transport_class: document.transport_class,
  relation_basis: document.relations.relation_basis,
  content_imported: false
}));
const report = {
  schema: 'asa-slim.document-import-incremental-dry-run',
  mode: 'READ_ONLY_DRY_RUN',
  persisted: false,
  writes: [],
  project_id: projection.project_id,
  planned_records: planned,
  summary: { unchanged_preserved: reconciliation.results.filter((item) => item.classification === 'UNCHANGED').length, new_source: planned.length, content_imported: 0, quarantine_blocked: planned.filter((item) => item.transport_class === 'Quarentena').length }
};
const output = path.join(root, 'reports', 'document-import-incremental-dry-run-asa_core_slim.json');
fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify({ schema: report.schema, persisted: false, planned: planned.length, output }, null, 2)}\n`);
