const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TaskRepository } = require('../src/objects/task/task-repository');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-tasks-simulation.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-tasks-import-20261201-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-tasks-import.json');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function main() {
  const importReport = readJson(sourceReport);
  if (importReport.summary.ready_count === 0) throw new Error('NO_READY_TASKS');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) {
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.copyFileSync(dataPath, backupPath);
  }
  const store = await new SqliteWasmStore().open();
  const repository = new TaskRepository(store);
  const existing = new Map(repository.list().map((task) => [task.id, task]));
  const results = [];
  try {
    for (const entry of importReport.records) {
      if (!['READY', 'QUARANTINED'].includes(entry.status)) {
        results.push({ status: 'REQUIRES_REVIEW', id: entry.record.id, findings: entry.findings });
        continue;
      }
      const task = entry.record;
      const prior = existing.get(task.id);
      if (prior) {
        const comparableFields = ['id_origem', 'reconciliacao_status', 'projeto', 'project_id', 'descricao', 'status', 'tipo', 'tipo_fluxo', 'continuidade', 'fase', 'gate', 'wbs_id', 'parent_task_id', 'ticket_ref', 'data_inclusao', 'inicio', 'fim', 'origem', 'observacao'];
        const changed = comparableFields.some((field) => JSON.stringify(prior[field] ?? null) !== JSON.stringify(task[field] ?? null));
        if (changed) {
          const updated = repository.update(task.id, task);
          existing.set(updated.id, updated);
          results.push({ status: 'UPDATED', id: updated.id, projeto: updated.projeto, changed_fields: comparableFields.filter((field) => JSON.stringify(prior[field] ?? null) !== JSON.stringify(task[field] ?? null)) });
        } else {
          results.push({ status: 'REPLAY', id: prior.id, projeto: prior.projeto });
        }
        continue;
      }
      const created = repository.create(task);
      existing.set(created.id, created);
      results.push({ status: entry.status === 'QUARANTINED' ? 'COMMITTED_QUARANTINE' : 'COMMITTED', id: created.id, projeto: created.projeto });
    }
  } finally {
    store.close();
  }
  const report = {
    schema: 'asa-slim.persist-tasks-import.v1',
    operation_id: operationId,
    mode: 'CONTROLLED_PARTIAL_PERSISTENCE',
    source_report: sourceReport,
    target: dataPath,
    writes_to_asa_core: false,
    backup: fs.existsSync(backupPath) ? backupPath : null,
    status: 'COMMITTED_WITH_REVIEW_ITEMS',
    summary: {
      source_count: results.length,
      committed_count: results.filter((item) => item.status === 'COMMITTED').length,
      updated_count: results.filter((item) => item.status === 'UPDATED').length,
      committed_quarantine_count: results.filter((item) => item.status === 'COMMITTED_QUARANTINE').length,
      replay_count: results.filter((item) => item.status === 'REPLAY').length,
      requires_review_count: results.filter((item) => item.status === 'REQUIRES_REVIEW').length
    },
    results,
    generated_at: new Date().toISOString()
  };
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}

main().catch((error) => { console.error(error.message); process.exit(1); });
