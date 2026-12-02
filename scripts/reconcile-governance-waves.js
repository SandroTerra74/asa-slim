const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'reconcile-governance-waves.json'));
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function rows(store) {
  const result = store.db.exec('SELECT * FROM governance_wave_bindings ORDER BY id');
  if (!result.length) return [];
  return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]])));
}
function parseDate(value) { const date = value ? new Date(value) : null; return date && !Number.isNaN(date.getTime()) ? date : null; }

async function main() {
  const store = await new SqliteWasmStore().open();
  const bindings = rows(store);
  const tasksResult = store.db.exec('SELECT id FROM tasks');
  const taskIds = new Set(tasksResult.length ? tasksResult[0].values.map((row) => String(row[0])) : []);
  const findings = [];
  const observations = [];
  const seenIds = new Set();
  const activeByTask = new Map();
  for (const binding of bindings) {
    if (seenIds.has(binding.binding_id)) findings.push({ severity: 'ERROR', code: 'DUPLICATE_BINDING_ID', binding_id: binding.binding_id });
    seenIds.add(binding.binding_id);
    if (!binding.task_id || !taskIds.has(String(binding.task_id))) findings.push({ severity: 'ERROR', code: 'BINDING_TASK_NOT_FOUND', binding_id: binding.binding_id, task_id: binding.task_id });
    const validFrom = parseDate(binding.valid_from);
    const validTo = parseDate(binding.valid_to);
    if (!validFrom) findings.push({ severity: 'ERROR', code: 'VALID_FROM_INVALID', binding_id: binding.binding_id });
    if (binding.valid_to && !validTo) findings.push({ severity: 'ERROR', code: 'VALID_TO_INVALID', binding_id: binding.binding_id });
    if (validFrom && validTo && validTo < validFrom) findings.push({ severity: 'ERROR', code: 'VALIDITY_INTERVAL_INVALID', binding_id: binding.binding_id });
    if (binding.status === 'ACTIVE') {
      if (binding.valid_to) findings.push({ severity: 'ERROR', code: 'ACTIVE_BINDING_HAS_END', binding_id: binding.binding_id });
      const key = String(binding.task_id);
      activeByTask.set(key, [...(activeByTask.get(key) || []), binding.binding_id]);
    } else if (binding.status === 'HISTORICAL' && !binding.valid_to) {
      findings.push({ severity: 'WARNING', code: 'HISTORICAL_BINDING_WITHOUT_END', binding_id: binding.binding_id });
    } else if (!['ACTIVE', 'HISTORICAL'].includes(binding.status)) {
      findings.push({ severity: 'ERROR', code: 'BINDING_STATUS_INVALID', binding_id: binding.binding_id, status: binding.status });
    }
  }
  for (const [taskId, ids] of activeByTask) if (ids.length > 1) findings.push({ severity: 'ERROR', code: 'MULTIPLE_ACTIVE_BINDINGS_PER_TASK', task_id: taskId, binding_ids: ids });
  const activeCount = bindings.filter((binding) => binding.status === 'ACTIVE').length;
  const historicalCount = bindings.filter((binding) => binding.status === 'HISTORICAL').length;
  if (bindings.length) observations.push({ code: 'WAVE_AUTHORITY_SOURCE', source: 'asa-core.registry.projects.core_governance.wave_bindings.json', persisted_count: bindings.length, active_count: activeCount, historical_count: historicalCount });
  const report = {
    schema: 'asa-slim.reconcile-governance-waves.v1', mode: 'READ_ONLY_DRY_RUN',
    operation_id: 'governance-wave-authority-reconciliation-20261202-001', persisted: false,
    status: findings.some((finding) => finding.severity === 'ERROR') ? 'REQUIRES_REVIEW' : 'READY_FOR_GATE',
    source_refs: ['governance_wave_bindings', 'tasks'],
    summary: { bindings: bindings.length, active: activeCount, historical: historicalCount, task_references: bindings.length, findings: findings.length, observations: observations.length },
    findings, observations,
    policy: { read_only: true, auto_correction: false, one_active_binding_per_task: true, active_requires_open_interval: true, historical_requires_closed_interval: true }
  };
  store.close();
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: 'OK', result: report.status, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
