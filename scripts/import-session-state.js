const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const defaultSource = path.resolve(root, '..', '..', 'asa-core', 'registry', 'session-state.json');
const sourcePath = path.resolve(process.argv[2] || defaultSource);
const reportPath = path.resolve(process.argv[3] || path.join(root, 'reports', 'import-session-state-simulation.json'));

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }

const source = readJson(sourcePath);
const findings = [];
for (const field of ['schema_version', 'timestamp', 'estado', 'resumo', 'task_ativa', 'snapshot']) {
  if (source[field] === undefined || source[field] === null || source[field] === '') findings.push({ code: 'REQUIRED_FIELD_MISSING', field });
}
if (!Array.isArray(source.pendencias)) findings.push({ code: 'PENDENCIAS_ARRAY_REQUIRED', field: 'pendencias' });
if (source.task_ativa !== undefined && source.task_ativa !== null) source.task_ativa = String(source.task_ativa);

const record = {
  id: 'SESSION-CURRENT',
  id_origem: 'registry/session-state.json',
  schema_version: source.schema_version ?? null,
  timestamp: source.timestamp ?? null,
  estado: source.estado ?? null,
  resumo: source.resumo ?? null,
  pendencias: Array.isArray(source.pendencias) ? source.pendencias : [],
  task_ativa: source.task_ativa ?? null,
  snapshot: source.snapshot ?? null,
  encoding: source.encoding ?? null,
  origem: 'asa-core.registry.session-state'
};

const report = {
  schema: 'asa-slim.import-session-state.v1',
  mode: 'READ_ONLY_INVENTORY',
  source: sourcePath,
  target: 'asa-slim',
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  summary: { source_records: 1, ready_count: findings.length === 0 ? 1 : 0, requires_review_count: findings.length === 0 ? 0 : 1, singleton: true, finding_count: findings.length },
  findings,
  records: [{ status: findings.length === 0 ? 'READY_FOR_CONTRACT' : 'REQUIRES_REVIEW', record }]
};
writeJson(reportPath, report);
console.log(JSON.stringify({ status: 'OK', mode: report.mode, summary: report.summary, report: reportPath }));
