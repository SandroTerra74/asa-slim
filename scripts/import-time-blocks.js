const fs = require('node:fs');
const path = require('node:path');
const { validateTimeBlock } = require('../src/contracts/time-block');

const DEFAULT_SOURCE = path.resolve(__dirname, '..', '..', '..', 'asa-core', 'registry', 'time_tracking.json');

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function normalize(block, canonicalId) {
  return {
    id: canonicalId,
    id_origem: String(block.id),
    task_id: String(block.task_id || ''),
    projeto: block.projeto,
    tarefa: block.tarefa ?? null,
    data: block.data ?? null,
    inicio: block.inicio,
    fim: block.fim ?? null,
    status: block.status,
    duracao_horas: block.duracao_horas ?? null,
    observacao: block.observacao ?? null,
    origem: 'asa-core.registry.time_tracking'
  };
}

function inspect(block, canonicalId) {
  const record = normalize(block, canonicalId);
  try {
    validateTimeBlock(record);
    return { status: 'READY', record, findings: [] };
  } catch (error) {
    return { status: 'REQUIRES_REVIEW', record, findings: [{ code: error.message, field: 'record' }] };
  }
}

const source = path.resolve(argument('--source', DEFAULT_SOURCE));
const reportPath = path.resolve(argument('--report', path.join(__dirname, '..', 'reports', 'import-time-blocks-simulation.json')));
const payload = readJson(source);
const blocks = payload.logs || payload;
if (!Array.isArray(blocks)) throw new Error('SOURCE_TIME_BLOCKS_ARRAY_REQUIRED');
const groups = blocks.reduce((map, block, index) => { const id = String(block.id); if (!map[id]) map[id] = []; map[id].push({ block, index }); return map; }, {});
const canonicalByIndex = new Map();
for (const [sourceId, group] of Object.entries(groups)) {
  if (group.length === 1) canonicalByIndex.set(group[0].index, sourceId);
  else group.sort((a, b) => String(a.block.inicio || '').localeCompare(String(b.block.inicio || ''))).forEach((item, index) => canonicalByIndex.set(item.index, `${sourceId}-${String(index + 1).padStart(3, '0')}`));
}
const records = blocks.map((block, index) => inspect(block, canonicalByIndex.get(index)));
const ids = records.map((entry) => entry.record.id);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
const report = {
  schema: 'asa-slim.import-time-blocks.v1',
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
    duplicate_id_count: [...new Set(duplicateIds)].length,
    normalized_id_count: records.filter((item) => item.record.id !== item.record.id_origem).length
  },
  records
};
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'OK', mode: report.mode, summary: report.summary, report: reportPath }));
