const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const outputPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'reconcile-time-blocks.json'));
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function rows(store, table) { const result = store.db.exec(`SELECT * FROM ${table}`); if (!result.length) return []; return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]]))); }

async function main() {
  const store = await new SqliteWasmStore({ persistOnOpen: false }).open();
  const blocks = rows(store, 'time_blocks');
  const tasks = rows(store, 'tasks');
  const taskById = new Map(tasks.map((task) => [String(task.id), task]));
  const findings = [];
  const observations = [];
  const activeByTask = new Map();
  const origins = new Map();
  for (const block of blocks) {
    const originKey = block.id_origem ? `${block.origem}|${block.id_origem}` : null;
    if (originKey) {
      const prior = origins.get(originKey);
      if (prior) {
        const sameInterval = prior.task_id === block.task_id && prior.projeto === block.projeto && prior.inicio === block.inicio && prior.fim === block.fim;
        if (sameInterval) findings.push({ severity: 'ERROR', code: 'DUPLICATE_BLOCK_ORIGIN', block_id: block.id, prior_block_id: prior.id, origin_key: originKey });
        else observations.push({ code: 'SOURCE_ID_REUSED_WITH_DISTINCT_INTERVAL', origin_key: originKey, block_id: block.id, prior_block_id: prior.id });
      } else origins.set(originKey, block);
    }
    const task = taskById.get(String(block.task_id));
    if (!task) findings.push({ severity: 'ERROR', code: 'BLOCK_TASK_NOT_FOUND', block_id: block.id, task_id: block.task_id });
    else if (block.projeto !== task.projeto) findings.push({ severity: 'ERROR', code: 'BLOCK_PROJECT_MISMATCH', block_id: block.id, task_id: block.task_id, block_project: block.projeto, task_project: task.projeto });
    if (block.status === 'EM_ANDAMENTO') {
      activeByTask.set(String(block.task_id), (activeByTask.get(String(block.task_id)) || 0) + 1);
      if (block.fim) findings.push({ severity: 'ERROR', code: 'ACTIVE_BLOCK_HAS_END', block_id: block.id });
    } else if (!block.fim) findings.push({ severity: 'WARNING', code: 'CLOSED_BLOCK_WITHOUT_END', block_id: block.id, status: block.status });
    if (block.duracao_horas !== null && block.duracao_horas !== undefined && Number(block.duracao_horas) < 0) findings.push({ severity: 'ERROR', code: 'NEGATIVE_BLOCK_DURATION', block_id: block.id });
  }
  for (const [taskId, count] of activeByTask) if (count > 1) findings.push({ severity: 'ERROR', code: 'MULTIPLE_ACTIVE_BLOCKS_PER_TASK', task_id: taskId, count });
  const activeCount = blocks.filter((block) => block.status === 'EM_ANDAMENTO').length;
  if (activeCount === 1) observations.push({ code: 'SINGLE_ACTIVE_BLOCK', block_id: blocks.find((block) => block.status === 'EM_ANDAMENTO').id });
  const report = {
    schema: 'asa-slim.reconcile-time-blocks.v1', mode: 'READ_ONLY_DRY_RUN', operation_id: 'time-block-reconciliation-20261202-001', persisted: false,
    status: findings.some((finding) => finding.severity === 'ERROR') ? 'REQUIRES_REVIEW' : 'READY_FOR_GATE',
    source_refs: ['time_blocks', 'tasks'],
    summary: { time_blocks: blocks.length, tasks: tasks.length, active_blocks: activeCount, findings: findings.length, observations: observations.length },
    findings, observations,
    policy: { read_only: true, auto_correction: false, task_reference: 'ERROR', project_alignment: 'ERROR', one_active_block_per_task: true, active_block_without_end: 'ERROR', closed_block_without_end: 'WARNING' }
  };
  store.close();
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: 'OK', result: report.status, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
