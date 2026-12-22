const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { ApontamentoRepository } = require('../src/objects/apontamento/apontamento-repository');

const root = path.resolve(__dirname, '..');
const reportPath = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-apontamentos-simulation.json'));
const requestedOutputPath = path.join(root, 'reports', 'persist-apontamentos-import.json');
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const backupDir = path.join(root, 'data', 'backups');
const operationId = 'persist-apontamentos-import-20261201-001';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function main() {
  const importReport = readJson(reportPath);
  if (importReport.summary.requires_review_count !== 0) throw new Error('IMPORT_REPORT_REQUIRES_REVIEW');
  if (!importReport.records.every((entry) => entry.status === 'READY')) throw new Error('IMPORT_REPORT_NOT_READY');

  const backupPath = fs.existsSync(dataPath)
    ? path.join(backupDir, `${operationId}.sqlite`)
    : null;
  if (backupPath && !fs.existsSync(backupPath)) {
    fs.mkdirSync(backupDir, { recursive: true });
    fs.copyFileSync(dataPath, backupPath);
  }

  const store = await new SqliteWasmStore().open();
  const repository = new ApontamentoRepository(store);
  const existingItems = repository.list();
  const existing = new Map(existingItems.filter((item) => item.id_origem).map((item) => [`${item.origem}|${item.id_origem}`, item]));
  const existingById = new Map(existingItems.map((item) => [item.id, item]));
  const results = [];
  try {
    for (const entry of importReport.records) {
      const note = entry.record;
      const key = `${note.origem}|${note.id_origem}`;
      const prior = existing.get(key);
      if (prior) {
        results.push({ status: 'REPLAY', id: prior.id, id_origem: note.id_origem });
        continue;
      }
      const idCollision = existingById.get(note.id);
      let createInput = note;
      let resultStatus = 'COMMITTED';
      let collision = null;
      if (idCollision) {
        // Local fixture IDs may predate the canonical import. Never overwrite them;
        // retain the canonical source identity in id_origem and allocate a local ID.
        createInput = { ...note, id: repository.nextId() };
        resultStatus = 'COMMITTED_ID_REMAP';
        collision = {
          source_id: note.id,
          existing_id: idCollision.id,
          existing_id_origem: idCollision.id_origem,
          reason: 'LOCAL_ID_ALREADY_OCCUPIED_BY_DIFFERENT_RECORD'
        };
      }
      const created = repository.create(createInput);
      existing.set(key, created);
      existingById.set(created.id, created);
      results.push({ status: resultStatus, id: created.id, source_id: note.id, id_origem: created.id_origem, collision });
    }
  } finally {
    store.close();
  }

  const report = {
    schema: 'asa-slim.persist-apontamentos-import.v1',
    operation_id: operationId,
    mode: 'CONTROLLED_LOCAL_PERSISTENCE',
    source_report: reportPath,
    target: dataPath,
    writes_to_asa_core: false,
    backup: backupPath,
    status: 'COMMITTED',
    summary: {
      source_count: results.length,
      committed_count: results.filter((item) => item.status === 'COMMITTED').length,
      remapped_count: results.filter((item) => item.status === 'COMMITTED_ID_REMAP').length,
      replay_count: results.filter((item) => item.status === 'REPLAY').length
    },
    results,
    generated_at: new Date().toISOString()
  };
  const outputPath = fs.existsSync(requestedOutputPath)
    ? path.join(root, 'reports', 'persist-apontamentos-import-replay.json')
    : requestedOutputPath;
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}

main().catch((error) => { console.error(error.message); process.exit(1); });
