const fs = require('node:fs');
const path = require('node:path');

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}
function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }

const root = path.resolve(__dirname, '..');
const importReportPath = path.resolve(argument('--import-report', path.join(root, 'reports', 'import-apontamentos-canonical-preflight-20261222.json')));
const tasklistPath = path.resolve(argument('--tasklist', path.join(root, '..', '..', 'asa-core', 'registry', 'master_tasklist.json')));
const outputPath = path.resolve(argument('--out', path.join(root, 'reports', 'preflight-apontamentos-canonical-20261222.json')));
const importReport = readJson(importReportPath);
const tasklist = readJson(tasklistPath);
const taskIds = new Set((tasklist.aggregated_tasks || []).map((task) => String(task.id)));
const records = importReport.records.map((entry) => entry.record);
const linked = records.filter((record) => record.task_id || (record.task_ids || []).length);
const unlinked = records.filter((record) => !record.task_id && !(record.task_ids || []).length);
const taskReferences = records.flatMap((record) => [record.task_id, ...(record.task_ids || [])]).filter(Boolean).map(String);
const missingTaskReferences = [...new Set(taskReferences.filter((id) => !taskIds.has(id)))];
const duplicateSourceIds = [...new Set(records.map((record) => record.id_origem).filter(Boolean).filter((id, index, all) => all.indexOf(id) !== index))];
const encodingFindings = records.filter((record) => /[�]|Ã[\x80-\xBF]|Â[\x80-\xBF]|ï¿½/.test(`${record.titulo || ''} ${record.conteudo || ''}`)).map((record) => ({ id: record.id, id_origem: record.id_origem }));
const report = {
  schema: 'asa-slim.preflight-apontamentos-canonical.v1',
  mode: 'READ_ONLY_PREFLIGHT',
  source_report: importReportPath,
  tasklist: tasklistPath,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  coverage: { source_count: records.length, ready_count: importReport.summary.ready_count, requires_review_count: importReport.summary.requires_review_count, linked_count: linked.length, unlinked_count: unlinked.length, missing_task_reference_count: missingTaskReferences.length, encoding_finding_count: encodingFindings.length, duplicate_source_id_count: duplicateSourceIds.length },
  unlinked_records: unlinked.map((record) => ({ id: record.id, id_origem: record.id_origem, projeto: record.projeto, titulo: record.titulo })),
  missing_task_references: missingTaskReferences,
  encoding_findings: encodingFindings,
  duplicate_source_ids: duplicateSourceIds,
  ready_for_persistence_gate: importReport.summary.requires_review_count === 0 && missingTaskReferences.length === 0 && encodingFindings.length === 0 && duplicateSourceIds.length === 0
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, coverage: report.coverage, ready_for_persistence_gate: report.ready_for_persistence_gate, report: outputPath }));
