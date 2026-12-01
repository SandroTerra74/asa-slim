const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SOURCE = path.resolve(
  __dirname,
  '..',
  '..',
  '..',
  'asa-core',
  'projects',
  'asa-wcc',
  'sandbox',
  'f2-organizer-apontamentos-planner',
  'fixtures',
  'register-apontamento-fixture-20261130',
  'registry',
  'project_notes.json'
);
const DEFAULT_IMPORT = path.resolve(__dirname, '..', 'reports', 'import-apontamentos-simulation.json');
const DEFAULT_OUTPUT = path.resolve(__dirname, '..', 'reports', 'reconcile-apontamentos-simulation.json');

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

const sourcePath = path.resolve(argument('--source', DEFAULT_SOURCE));
const importPath = path.resolve(argument('--import-report', DEFAULT_IMPORT));
const outputPath = path.resolve(argument('--out', DEFAULT_OUTPUT));
const sourcePayload = readJson(sourcePath);
const sourceNotes = Array.isArray(sourcePayload) ? sourcePayload : sourcePayload.notes;
const importReport = readJson(importPath);
const sourceIds = sourceNotes.map((note) => note.id);
const importedIds = importReport.records.map((entry) => entry.record.id_origem).filter(Boolean);
const sourceSet = new Set(sourceIds);
const importedSet = new Set(importedIds);
const missing = sourceIds.filter((id) => !importedSet.has(id));
const extra = importedIds.filter((id) => !sourceSet.has(id));
const duplicateSourceIds = sourceIds.filter((id, index) => sourceIds.indexOf(id) !== index);
const duplicateImportedIds = importedIds.filter((id, index) => importedIds.indexOf(id) !== index);
const projectCounts = {};
for (const entry of importReport.records) {
  const project = entry.record.projeto || 'SEM_PROJETO';
  projectCounts[project] = (projectCounts[project] || 0) + 1;
}
const report = {
  schema: 'asa-slim.reconcile-apontamentos-import.v1',
  mode: 'READ_ONLY_COMPARISON',
  source: sourcePath,
  import_report: importPath,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  counts: { source: sourceIds.length, imported: importedIds.length },
  identifiers: {
    missing_in_import: missing,
    extra_in_import: extra,
    duplicate_source: [...new Set(duplicateSourceIds)],
    duplicate_import: [...new Set(duplicateImportedIds)]
  },
  project_counts: projectCounts,
  ready_for_next_gate: missing.length === 0 && extra.length === 0 && duplicateSourceIds.length === 0 && duplicateImportedIds.length === 0 && importReport.summary.requires_review_count === 0
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, ready_for_next_gate: report.ready_for_next_gate, counts: report.counts, report: outputPath }));
