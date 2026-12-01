const fs = require('node:fs');
const path = require('node:path');
const { validateTask } = require('../src/contracts/task');

const DEFAULT_SOURCE = path.resolve(__dirname, '..', '..', '..', 'asa-core', 'registry', 'master_tasklist.json');

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function normalize(task) {
  const quarantined = !task.projeto;
  return {
    id: String(task.id),
    id_origem: String(task.id),
    projeto: task.projeto ?? task.project ?? 'QUARENTENA',
    reconciliacao_status: quarantined ? 'QUARENTENA' : 'NORMALIZADA',
    descricao: task.descricao ?? task.desc,
    status: task.status || 'PLANEJADO',
    tipo: task.tipo ?? null,
    tipo_fluxo: task.tipo_fluxo ?? task.flow_type ?? null,
    continuidade: task.continuidade ?? null,
    fase: task.fase ?? task.phase ?? null,
    gate: task.gate ?? null,
    wbs_id: task.wbs_id ?? null,
    parent_task_id: task.parent_task_id ? String(task.parent_task_id) : null,
    ticket_ref: task.ticket_ref ?? null,
    data_inclusao: task.data_inclusao ?? null,
    inicio: task.inicio ?? null,
    fim: task.fim ?? null,
    origem: 'asa-core.registry.master_tasklist',
    observacao: quarantined
      ? `Projeto ausente na fonte; registro mantido em QUARENTENA. ${task.observacao || ''}`.trim()
      : (task.observacao ?? null)
  };
}

function inspect(task) {
  const record = normalize(task);
  try {
    validateTask(record);
    return { status: record.reconciliacao_status === 'QUARENTENA' ? 'QUARANTINED' : 'READY', record, findings: [] };
  } catch (error) {
    return { status: 'REQUIRES_REVIEW', record, findings: [{ code: error.message, field: 'record' }] };
  }
}

const source = path.resolve(argument('--source', DEFAULT_SOURCE));
const reportPath = path.resolve(argument('--report', path.join(__dirname, '..', 'reports', 'import-tasks-simulation.json')));
const payload = readJson(source);
const tasks = payload.aggregated_tasks || payload.tasks;
if (!Array.isArray(tasks)) throw new Error('SOURCE_TASKS_ARRAY_REQUIRED');
const records = tasks.map(inspect);
const ids = records.map((entry) => entry.record.id);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
const report = {
  schema: 'asa-slim.import-tasks.v1',
  mode: 'READ_ONLY_SIMULATION',
  source,
  target: 'asa-slim',
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  summary: {
    source_count: records.length,
    ready_count: records.filter((item) => item.status === 'READY').length,
    requires_review_count: records.filter((item) => item.status === 'REQUIRES_REVIEW').length,
    quarantine_count: records.filter((item) => item.status === 'QUARANTINED').length,
    duplicate_id_count: [...new Set(duplicateIds)].length
  },
  records
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, summary: report.summary, report: reportPath }));
