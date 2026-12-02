const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-projects-simulation.json'));
const outputPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'reconcile-projects.json'));
const asaCoreRoot = path.resolve(root, '..', '..', 'asa-core');

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function checkPath(relativePath) { return relativePath ? fs.existsSync(path.join(asaCoreRoot, relativePath)) : false; }

const report = readJson(sourceReport);
const records = report.records.map((entry) => {
  const findings = [...entry.findings];
  const tasklistExists = checkPath(entry.record.tasklist_path);
  const manifestExists = fs.existsSync(entry.source);
  if (!manifestExists) findings.push({ code: 'MANIFEST_MISSING' });
  if (!tasklistExists) findings.push({ code: 'TASKLIST_PATH_MISSING', path: entry.record.tasklist_path });
  return {
    status: findings.length ? 'REQUIRES_REVIEW' : 'RECONCILED',
    id: entry.record.id || null,
    source: entry.source,
    checks: { manifest_exists: manifestExists, tasklist_exists: tasklistExists },
    findings
  };
});
const output = {
  schema: 'asa-slim.reconcile-projects.v1',
  mode: 'READ_ONLY_RECONCILIATION',
  source_report: sourceReport,
  source_root: asaCoreRoot,
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  summary: {
    source_count: records.length,
    reconciled_count: records.filter((item) => item.status === 'RECONCILED').length,
    requires_review_count: records.filter((item) => item.status === 'REQUIRES_REVIEW').length
  },
  records
};
fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: output.mode, summary: output.summary, report: outputPath }));
