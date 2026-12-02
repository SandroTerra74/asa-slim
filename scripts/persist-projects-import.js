const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { ProjectRepository } = require('../src/objects/project/project-repository');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-projects-simulation.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-projects-import-20261202-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-projects-import.json');
function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }

async function main() {
  const importReport = readJson(sourceReport);
  if (importReport.summary.ready_count === 0) throw new Error('NO_READY_PROJECTS');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) { fs.mkdirSync(path.dirname(backupPath), { recursive: true }); fs.copyFileSync(dataPath, backupPath); }
  const store = await new SqliteWasmStore().open();
  const repository = new ProjectRepository(store);
  const existing = new Map(repository.list().map((project) => [project.id, project]));
  const results = [];
  try {
    for (const entry of importReport.records) {
      const project = entry.record;
      const prior = existing.get(project.id);
      if (prior) { results.push({ status: 'REPLAY', id: prior.id, reconciliacao_status: prior.reconciliacao_status }); continue; }
      const created = repository.create(project); existing.set(created.id, created); results.push({ status: entry.status === 'READY' ? 'COMMITTED' : 'COMMITTED_QUARANTINE', id: created.id, findings: entry.findings });
    }
  } finally { store.close(); }
  const report = {
    schema: 'asa-slim.persist-projects-import.v1', operation_id: operationId,
    mode: 'CONTROLLED_PARTIAL_PERSISTENCE', source_report: sourceReport, target: dataPath,
    writes_to_asa_core: false, backup: fs.existsSync(backupPath) ? backupPath : null,
    status: 'COMMITTED_WITH_REVIEW_ITEMS',
    summary: { source_count: results.length, committed_count: results.filter((item) => item.status === 'COMMITTED').length, committed_quarantine_count: results.filter((item) => item.status === 'COMMITTED_QUARANTINE').length, replay_count: results.filter((item) => item.status === 'REPLAY').length, requires_review_count: results.filter((item) => item.status === 'REQUIRES_REVIEW').length },
    results, generated_at: new Date().toISOString()
  };
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error.message); process.exit(1); });
