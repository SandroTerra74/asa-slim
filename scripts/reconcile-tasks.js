const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'reconcile-tasks.json'));
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function rows(store, table) { const result = store.db.exec(`SELECT * FROM ${table}`); if (!result.length) return []; return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]]))); }
function arrayValue(value) { return value ? JSON.parse(value) : []; }

async function main() {
  const store = await new SqliteWasmStore({ persistOnOpen: false }).open();
  const tasks = rows(store, 'tasks');
  const projects = rows(store, 'projects');
  const blocks = rows(store, 'time_blocks');
  const notes = rows(store, 'apontamentos');
  const taskIds = new Set(tasks.map((task) => String(task.id)));
  const projectIds = new Set(projects.map((project) => String(project.id)));
  const findings = [];
  const observations = [];
  let pendingProjectMigration = 0;
  const seenOrigin = new Map();
  for (const task of tasks) {
    const originKey = task.id_origem ? `${task.origem}|${task.id_origem}` : null;
    if (originKey) { if (seenOrigin.has(originKey)) findings.push({ severity: 'ERROR', code: 'DUPLICATE_TASK_ORIGIN', task_id: task.id, prior_task_id: seenOrigin.get(originKey), origin_key: originKey }); else seenOrigin.set(originKey, task.id); }
    if (task.reconciliacao_status !== 'QUARENTENA' && !projectIds.has(String(task.project_id))) {
      pendingProjectMigration += 1;
      observations.push({ code: 'PROJECT_MIGRATION_PENDING', task_id: task.id, projeto: task.projeto, project_id: task.project_id });
    }
    if (task.parent_task_id && !taskIds.has(String(task.parent_task_id))) findings.push({ severity: 'WARNING', code: 'PARENT_TASK_NOT_FOUND', task_id: task.id, parent_task_id: task.parent_task_id });
  }
  const activeBlocksByTask = new Map();
  for (const block of blocks.filter((entry) => entry.status === 'EM_ANDAMENTO')) activeBlocksByTask.set(String(block.task_id), (activeBlocksByTask.get(String(block.task_id)) || 0) + 1);
  for (const task of tasks) {
    const activeCount = activeBlocksByTask.get(String(task.id)) || 0;
    if (task.status === 'EM_ANDAMENTO' && activeCount === 0) findings.push({ severity: 'ERROR', code: 'ACTIVE_TASK_WITHOUT_OPEN_BLOCK', task_id: task.id });
    if (activeCount > 1) findings.push({ severity: 'ERROR', code: 'TASK_WITH_MULTIPLE_OPEN_BLOCKS', task_id: task.id, count: activeCount });
  }
  for (const block of blocks) if (!taskIds.has(String(block.task_id))) findings.push({ severity: 'ERROR', code: 'BLOCK_TASK_NOT_FOUND', block_id: block.id, task_id: block.task_id });
  for (const note of notes) {
    for (const taskId of [...(note.task_id ? [note.task_id] : []), ...arrayValue(note.task_ids)]) if (taskId && !taskIds.has(String(taskId))) findings.push({ severity: 'WARNING', code: 'NOTE_TASK_NOT_FOUND', note_id: note.id, task_id: taskId });
  }
  const quarantinedTasks = tasks.filter((task) => task.reconciliacao_status === 'QUARENTENA').length;
  if (quarantinedTasks) observations.push({ code: 'TASK_QUARANTINE_PRESERVED', count: quarantinedTasks });
  const orphanParentCount = findings.filter((finding) => finding.code === 'PARENT_TASK_NOT_FOUND').length;
  const report = {
    schema: 'asa-slim.reconcile-tasks.v1', mode: 'READ_ONLY_DRY_RUN', operation_id: 'task-reconciliation-20261202-001', persisted: false,
    status: findings.some((finding) => finding.severity === 'ERROR') ? 'REQUIRES_REVIEW' : 'READY_FOR_GATE',
    source_refs: ['tasks', 'projects', 'time_blocks', 'apontamentos'],
    summary: { tasks: tasks.length, projects: projects.length, time_blocks: blocks.length, apontamentos: notes.length, quarantined_tasks: quarantinedTasks, pending_project_migration: pendingProjectMigration, parent_orphans: orphanParentCount, findings: findings.length, observations: observations.length },
    findings, observations,
    policy: { read_only: true, auto_correction: false, missing_project: 'OBSERVATION_UNTIL_PROJECT_IMPORT', duplicate_origin: 'ERROR', missing_parent: 'WARNING', active_task_requires_open_block: 'ERROR', missing_note_task: 'WARNING' }
  };
  store.close();
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: 'OK', result: report.status, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
