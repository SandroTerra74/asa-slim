const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'reconcile-governance-cross-domain.json'));
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function rows(store, table) {
  const result = store.db.exec(`SELECT * FROM ${table}`);
  if (!result.length) return [];
  return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]])));
}
function arrayValue(value) { return value ? JSON.parse(value) : []; }

async function main() {
  const store = await new SqliteWasmStore().open();
  const tasks = rows(store, 'tasks');
  const items = rows(store, 'governance_traceability_items');
  const actions = rows(store, 'governance_traceability_actions');
  const bindings = rows(store, 'governance_wave_bindings');
  const taskById = new Map(tasks.map((task) => [String(task.id), task]));
  const findings = [];
  const observations = [];
  const references = [];
  const checkTask = (sourceTable, sourceId, taskId, field) => {
    if (!taskId) return;
    const exists = taskById.has(String(taskId));
    references.push({ source_table: sourceTable, source_id: sourceId, field, task_id: String(taskId), exists });
    if (!exists) findings.push({ severity: 'ERROR', code: 'MISSING_TASK_REFERENCE', source_table: sourceTable, source_id: sourceId, field, task_id: String(taskId) });
  };
  for (const item of items) for (const taskId of arrayValue(item.task_ids)) checkTask('governance_traceability_items', item.ticket_id, taskId, 'task_ids');
  for (const action of actions) for (const taskId of arrayValue(action.task_ids)) checkTask('governance_traceability_actions', action.action_id, taskId, 'task_ids');
  for (const binding of bindings) checkTask('governance_wave_bindings', binding.binding_id, binding.task_id, 'task_id');
  const equivalentStatuses = new Set(['RESOLVIDO:CONCLUIDO', 'CONCLUIDO:CONCLUIDO']);
  let equivalentStatusCount = 0;
  for (const item of items) {
    for (const taskId of arrayValue(item.task_ids)) {
      const task = taskById.get(String(taskId));
      if (task && item.status && task.status && item.status !== task.status) {
        if (equivalentStatuses.has(`${item.status}:${task.status}`)) equivalentStatusCount += 1;
        else observations.push({ code: 'STATUS_SEMANTICS_NOT_COMPARABLE', source_id: item.ticket_id, task_id: String(taskId), governance_status: item.status, task_status: task.status, reason: 'Governance status describes ticket analysis; task status describes execution lifecycle.' });
      }
    }
  }
  const activeByTask = new Map();
  for (const binding of bindings.filter((entry) => entry.status === 'ACTIVE')) {
    const key = String(binding.task_id || '');
    activeByTask.set(key, (activeByTask.get(key) || 0) + 1);
  }
  for (const [taskId, count] of activeByTask) if (count > 1) findings.push({ severity: 'WARNING', code: 'MULTIPLE_ACTIVE_WAVE_BINDINGS', task_id: taskId, count });
  const report = {
    schema: 'asa-slim.reconcile-governance-cross-domain.v1', mode: 'READ_ONLY_DRY_RUN',
    operation_id: 'governance-cross-domain-reconciliation-20261202-001', persisted: false,
    status: findings.some((finding) => finding.severity === 'ERROR') ? 'REQUIRES_REVIEW' : 'READY_FOR_GATE',
    source_refs: ['governance_traceability_items', 'governance_traceability_actions', 'governance_wave_bindings', 'tasks'],
    summary: { tasks: tasks.length, traceability_items: items.length, traceability_actions: actions.length, wave_bindings: bindings.length, task_references: references.length, missing_task_references: findings.filter((finding) => finding.code === 'MISSING_TASK_REFERENCE').length, equivalent_statuses: equivalentStatusCount, status_semantics_not_comparable: observations.length, status_divergences: findings.filter((finding) => finding.code === 'TASK_STATUS_DIVERGENCE').length, finding_count: findings.length },
    findings, observations, references,
    policy: { read_only: true, auto_correction: false, missing_task_reference: 'ERROR', status_equivalence: ['RESOLVIDO=CONCLUIDO'], status_semantics_not_comparable: 'OBSERVATION', wave_authority_reconciliation: 'DEFERRED' }
  };
  store.close();
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: 'OK', result: report.status, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
