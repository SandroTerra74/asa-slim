const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourcePath = path.resolve(process.argv[2] || path.join(root, '..', '..', 'asa-core', 'registry', 'time_tracking.json'));
const importPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'import-time-blocks-simulation.json'));
const outputPath = path.join(root, 'reports', 'reconcile-time-blocks-simulation.json');

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function countsBy(records, selector) { return records.reduce((result, item) => { const key = selector(item) || 'N/D'; result[key] = (result[key] || 0) + 1; return result; }, {}); }

const sourcePayload = readJson(sourcePath);
const sourceBlocks = sourcePayload.logs || sourcePayload;
const importReport = readJson(importPath);
const records = importReport.records;
const sourceGrouped = sourceBlocks.reduce((map, block) => { const id = String(block.id); if (!map[id]) map[id] = []; map[id].push(block); return map; }, {});
const sourceDuplicateGroups = Object.values(sourceGrouped).filter((group) => group.length > 1).map((group) => ({
  id_origem: String(group[0].id),
  records: group.map((item) => ({ task_id: String(item.task_id), projeto: item.projeto, inicio: item.inicio, fim: item.fim, status: item.status }))
}));
const duplicateGroups = [];
const grouped = records.reduce((map, entry) => { const id = entry.record.id; if (!map[id]) map[id] = []; map[id].push(entry.record); return map; }, {});
for (const group of Object.values(grouped)) {
  if (group.length > 1) duplicateGroups.push({ id: group[0].id, records: group.map((item) => ({ task_id: item.task_id, projeto: item.projeto, inicio: item.inicio, fim: item.fim, status: item.status })) });
}
const report = {
  schema: 'asa-slim.reconcile-time-blocks-import.v1',
  mode: 'READ_ONLY_COMPARISON',
  source: sourcePath,
  import_report: importPath,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  counts: { source: sourceBlocks.length, imported: records.length, ready: importReport.summary.ready_count, requires_review: importReport.summary.requires_review_count },
  distribution: { source_by_status: countsBy(sourceBlocks, (item) => item.status), imported_by_status: countsBy(records, (item) => item.record.status) },
  source_duplicate_groups: sourceDuplicateGroups,
  normalized_id_count: importReport.summary.normalized_id_count || 0,
  duplicate_groups: duplicateGroups,
  ready_for_persistence: duplicateGroups.length === 0 && importReport.summary.requires_review_count === 0
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, ready_for_persistence: report.ready_for_persistence, counts: report.counts, duplicate_group_count: duplicateGroups.length, report: outputPath }));
