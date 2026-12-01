const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { SessionRepository } = require('../src/objects/session/session-repository');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-session-state-simulation.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-session-state-20261201-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-session-state.json');

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }

async function main() {
  const dryRun = readJson(sourceReport);
  if (dryRun.mode !== 'READ_ONLY_DRY_RUN') throw new Error('SESSION_DRY_RUN_REQUIRED');
  if (dryRun.summary.ready_count !== 1 || dryRun.summary.requires_review_count !== 0) throw new Error('SESSION_NOT_READY');
  const entry = dryRun.records[0];
  if (entry.status !== 'READY_FOR_CONTRACT') throw new Error('SESSION_RECORD_NOT_READY');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) {
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.copyFileSync(dataPath, backupPath);
  }
  const store = await new SqliteWasmStore().open();
  const repository = new SessionRepository(store);
  const current = repository.getCurrent();
  let result;
  try {
    if (current && JSON.stringify(current) === JSON.stringify({ ...entry.record, pendencias: entry.record.pendencias })) {
      result = { status: 'REPLAY', id: current.id };
    } else {
      const saved = repository.save(entry.record);
      result = { status: current ? 'REPLACED_CURRENT' : 'COMMITTED', id: saved.id, task_ativa: saved.task_ativa, estado: saved.estado };
    }
  } finally { store.close(); }
  const report = {
    schema: 'asa-slim.persist-session-state.v1',
    operation_id: operationId,
    mode: 'CONTROLLED_PERSISTENCE',
    source_report: sourceReport,
    target: dataPath,
    writes_to_asa_core: false,
    backup: fs.existsSync(backupPath) ? backupPath : null,
    status: 'COMMITTED',
    summary: { source_count: 1, committed_count: result.status === 'COMMITTED' ? 1 : 0, replaced_current_count: result.status === 'REPLACED_CURRENT' ? 1 : 0, replay_count: result.status === 'REPLAY' ? 1 : 0 },
    result,
    generated_at: new Date().toISOString()
  };
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}

main().catch((error) => { console.error(error.message); process.exit(1); });
