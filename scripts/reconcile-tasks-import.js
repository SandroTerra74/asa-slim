const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourcePath = path.resolve(process.argv[2] || path.join(root, '..', '..', 'asa-core', 'registry', 'master_tasklist.json'));
const importPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'import-tasks-simulation.json'));
const outputPath = path.join(root, 'reports', 'reconcile-tasks-simulation.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

const sourcePayload = readJson(sourcePath);
const sourceTasks = sourcePayload.aggregated_tasks || sourcePayload.tasks;
const importReport = readJson(importPath);
const sourceIds = sourceTasks.map((task) => String(task.id));
const importedIds = importReport.records.map((entry) => String(entry.record.id_origem));
const sourceSet = new Set(sourceIds);
const importedSet = new Set(importedIds);
const duplicateSource = sourceIds.filter((id, index) => sourceIds.indexOf(id) !== index);
const duplicateImported = importedIds.filter((id, index) => importedIds.indexOf(id) !== index);
const countsBy = (records, selector) => records.reduce((result, item) => {
  const key = selector(item) || 'N/D';
  result[key] = (result[key] || 0) + 1;
  return result;
}, {});
const report = {
  schema: 'asa-slim.reconcile-tasks-import.v1',
  mode: 'READ_ONLY_COMPARISON',
  source: sourcePath,
  import_report: importPath,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  counts: {
    source: sourceIds.length,
    imported: importedIds.length,
    ready: importReport.summary.ready_count,
    quarantined: importReport.summary.quarantine_count || 0,
    requires_review: importReport.summary.requires_review_count
  },
  identifiers: {
    missing_in_import: sourceIds.filter((id) => !importedSet.has(id)),
    extra_in_import: importedIds.filter((id) => !sourceSet.has(id)),
    duplicate_source: [...new Set(duplicateSource)],
    duplicate_import: [...new Set(duplicateImported)]
  },
  distribution: {
    source_by_status: countsBy(sourceTasks, (item) => item.status),
    imported_by_status: countsBy(importReport.records, (item) => item.status),
    imported_by_project: countsBy(importReport.records, (item) => item.record.projeto),
    imported_by_phase: countsBy(importReport.records, (item) => item.record.fase)
  },
  review_items: importReport.records.filter((entry) => entry.status === 'REQUIRES_REVIEW').map((entry) => ({
    id: entry.record.id,
    id_origem: entry.record.id_origem,
    projeto: entry.record.projeto,
    findings: entry.findings
  })),
  ready_for_persistence: importReport.summary.requires_review_count === 0 &&
    sourceIds.length === importedIds.length &&
    duplicateSource.length === 0 && duplicateImported.length === 0 &&
    sourceIds.every((id) => importedSet.has(id))
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, ready_for_persistence: report.ready_for_persistence, counts: report.counts, report: outputPath }));
