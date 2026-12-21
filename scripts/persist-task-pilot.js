'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TaskRepository } = require('../src/objects/task/task-repository');

const root = path.resolve(__dirname, '..');
const taskId = process.env.TASK_PILOT_ID || '20261218001';
const operationId = process.env.TASK_PILOT_OPERATION_ID || 'persist-task-pilot-20261218-001';
const sourcePath = path.resolve(process.env.TASK_PILOT_SOURCE || path.join(root, '..', '..', 'asa-core', 'registry', 'projects', 'asa_core_slim', 'tasklist.json'));
const dataPath = path.resolve(process.env.TASK_PILOT_DATA || path.join(root, 'data', 'asa-slim.sqlite'));
const backupPath = path.resolve(process.env.TASK_PILOT_BACKUP || path.join(root, 'data', 'backups', `${operationId}.sqlite`));
const outputPath = path.resolve(process.env.TASK_PILOT_REPORT || path.join(root, 'reports', `${operationId}.json`));

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
function normalize(task) {
  return {
    id: String(task.id), id_origem: String(task.id), projeto: task.projeto ?? task.project ?? 'QUARENTENA',
    reconciliacao_status: task.projeto ? 'NORMALIZADA' : 'QUARENTENA', descricao: task.descricao ?? task.desc,
    status: task.status || 'PLANEJADO', tipo: task.tipo ?? null, tipo_fluxo: task.tipo_fluxo ?? null,
    continuidade: task.continuidade ?? null, fase: task.fase ?? null, gate: task.gate ?? null,
    wbs_id: task.wbs_id ?? null, parent_task_id: task.parent_task_id ? String(task.parent_task_id) : null,
    ticket_ref: task.ticket_ref ?? null, data_inclusao: task.data_inclusao ?? null, inicio: task.inicio ?? null,
    fim: task.fim ?? null, origem: 'asa-core.registry.projects.asa_core_slim.tasklist', observacao: task.observacao ?? null
  };
}

async function main() {
  const source = readJson(sourcePath);
  const task = (source.tasks || []).find((item) => String(item.id) === taskId);
  if (!task) throw new Error(`TASK_NOT_FOUND:${taskId}`);
  if (task.projeto !== 'asa_core_slim') throw new Error(`TASK_OUT_OF_SCOPE:${task.projeto}`);
  const record = normalize(task);
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  if (!fs.existsSync(backupPath)) fs.copyFileSync(dataPath, backupPath);
  const store = await new SqliteWasmStore({ dataDir: path.dirname(dataPath), fileName: path.basename(dataPath), persistOnOpen: false }).open();
  const repository = new TaskRepository(store);
  const existing = repository.get(taskId);
  let result;
  if (existing) {
    const priorJournal = store.getJournal(operationId);
    if (priorJournal) {
      result = { status: 'REPLAY', id: taskId, projeto: existing.projeto, journal_status: priorJournal.status };
    } else {
      const now = new Date().toISOString();
      const journal = store.saveJournal({ operation_id: operationId, writer: 'persist-task-pilot', status: 'COMMITTED_RECONCILED', requested_by: 'operator-local', request_json: JSON.stringify({ task_id: taskId }), response_json: JSON.stringify({ id: taskId, reconciled_after_partial_failure: true }), created_at: now, updated_at: now });
      result = { status: 'RECONCILED', id: taskId, projeto: existing.projeto, journal_status: journal.status };
    }
  } else {
    const created = repository.create(record);
    try {
      const now = new Date().toISOString();
      const journal = store.saveJournal({ operation_id: operationId, writer: 'persist-task-pilot', status: 'COMMITTED', requested_by: 'operator-local', request_json: JSON.stringify({ task_id: taskId }), response_json: JSON.stringify({ id: created.id }), created_at: now, updated_at: now });
      result = { status: 'COMMITTED', id: created.id, projeto: created.projeto, journal_status: journal.status };
    } catch (error) {
      result = { status: 'PARTIAL_COMMIT', id: created.id, projeto: created.projeto, error: error?.message || String(error), recovery_required: true };
    }
  }
  store.close();
  const report = { schema: 'asa-slim.persist-task-pilot.v1', operation_id: operationId, mode: 'CONTROLLED_PARTIAL_PERSISTENCE', persisted: ['COMMITTED', 'RECONCILED', 'REPLAY'].includes(result.status), writes_to_asa_core: false, target: dataPath, backup: backupPath, source: sourcePath, task_id: taskId, result, summary: { committed_count: result.status === 'COMMITTED' ? 1 : 0, reconciled_count: result.status === 'RECONCILED' ? 1 : 0, replay_count: result.status === 'REPLAY' ? 1 : 0, partial_commit_count: result.status === 'PARTIAL_COMMIT' ? 1 : 0 }, generated_at: new Date().toISOString() };
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
