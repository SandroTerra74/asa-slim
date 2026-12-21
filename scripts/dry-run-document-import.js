'use strict';

const fs = require('node:fs');
const path = require('node:path');

const projectionPath = path.resolve(__dirname, '../reports/document-projection-asa_core_slim.json');
const outputPath = path.resolve(__dirname, '../reports/document-import-dry-run-asa_core_slim.json');
const projection = JSON.parse(fs.readFileSync(projectionPath, 'utf8'));

const plannedRecords = projection.documents.map((document) => ({
  operation: 'CREATE_DOCUMENT_METADATA',
  project_id: projection.project_id,
  document_id: document.document_id,
  relative_path: document.relative_path,
  source_hash: document.source_hash,
  status: document.status,
  transport_class: document.transport_class,
  relation_basis: document.relations.relation_basis,
  task_ids: document.relations.task_ids,
  content_imported: false
}));

const report = {
  schema: 'asa-slim.document-import-dry-run',
  version: '0.1.0',
  project_id: projection.project_id,
  source_projection: path.relative(path.resolve(__dirname, '..'), projectionPath).split(path.sep).join('/'),
  persisted: false,
  writes: [],
  planned_records: plannedRecords,
  summary: {
    total: plannedRecords.length,
    by_status: plannedRecords.reduce((acc, record) => {
      acc[record.status] = (acc[record.status] || 0) + 1;
      return acc;
    }, {}),
    content_imported: 0,
    blocked_by_quarantine: plannedRecords.filter((record) => record.transport_class === 'Quarentena').length
  }
};

fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify({ schema: report.schema, persisted: false, planned: report.summary.total, output: outputPath }, null, 2)}\n`);
