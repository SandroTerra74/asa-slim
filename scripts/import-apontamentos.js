const fs = require('node:fs');
const path = require('node:path');
const { validateApontamento } = require('../src/contracts/apontamento');

const DEFAULT_SOURCE = path.resolve(
  __dirname,
  '..',
  '..',
  '..',
  'asa-core',
  'projects',
  'asa-wcc',
  'sandbox',
  'f2-organizer-apontamentos-planner',
  'fixtures',
  'register-apontamento-fixture-20261130',
  'registry',
  'project_notes.json'
);

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function readNotes(sourcePath) {
  const text = fs.readFileSync(sourcePath, 'utf8').replace(/^\uFEFF/, '');
  const raw = JSON.parse(text);
  const notes = Array.isArray(raw) ? raw : raw.notes;
  if (!Array.isArray(notes)) throw new Error('SOURCE_NOTES_ARRAY_REQUIRED');
  return notes;
}

function normalize(note) {
  return {
    id: note.id,
    projeto: note.projeto,
    task_id: note.task_id ?? null,
    task_ids: note.task_ids || (note.task_id ? [note.task_id] : []),
    titulo: note.titulo,
    conteudo: note.conteudo ?? note.detalhes,
    prioridade: note.prioridade || 'P1',
    data_fim: note.data_fim ?? null,
    status: note.status || 'ABERTA',
    criado_em: note.criado_em,
    atualizado_em: note.atualizado_em ?? null,
    convertida_em: note.convertida_em ?? null,
    origem: note.origem || 'asa-core-import',
    observacao: note.observacao ?? null,
    inativado_em: note.inativado_em ?? null
  };
}

function inspect(note) {
  const normalized = normalize(note);
  try {
    validateApontamento(normalized);
    return { status: 'READY', record: normalized, findings: [] };
  } catch (error) {
    return {
      status: 'REQUIRES_REVIEW',
      record: normalized,
      findings: [{ code: error.message, field: 'record' }]
    };
  }
}

const source = path.resolve(argument('--source', DEFAULT_SOURCE));
const reportPath = path.resolve(argument(
  '--report',
  path.join(__dirname, '..', 'reports', 'import-apontamentos-simulation.json')
));
const notes = readNotes(source);
const records = notes.map(inspect);
const report = {
  schema: 'asa-slim.import-apontamentos.v1',
  mode: 'READ_ONLY_SIMULATION',
  source,
  target: 'asa-slim',
  writes_to_asa_core: false,
  writes_to_slim_storage: false,
  generated_at: new Date().toISOString(),
  summary: {
    source_count: records.length,
    ready_count: records.filter((item) => item.status === 'READY').length,
    requires_review_count: records.filter((item) => item.status === 'REQUIRES_REVIEW').length
  },
  records
};

fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({
  status: 'OK',
  mode: report.mode,
  source_count: report.summary.source_count,
  ready_count: report.summary.ready_count,
  requires_review_count: report.summary.requires_review_count,
  report: reportPath
}));
