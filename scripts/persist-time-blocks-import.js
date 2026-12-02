const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TimeBlockRepository } = require('../src/objects/time-block/time-block-repository');

const root = path.resolve(__dirname, '..');
const sourceReport = path.resolve(process.argv[2] || path.join(root, 'reports', 'import-time-blocks-simulation.json'));
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'persist-time-blocks-import-20261201-001';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'persist-time-blocks-import.json');

function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }

async function main() {
  const importReport = readJson(sourceReport);
  if (importReport.summary.requires_review_count > 0) throw new Error('TIME_BLOCKS_REQUIRE_REVIEW');
  const ids = importReport.records.map((entry) => entry.record.id);
  if (new Set(ids).size !== ids.length) throw new Error('DUPLICATE_CANONICAL_TIME_BLOCK_IDS');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) {
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.copyFileSync(dataPath, backupPath);
  }
  const store = await new SqliteWasmStore().open();
  const repository = new TimeBlockRepository(store);
  const existing = new Map(repository.list().map((block) => [block.id, block]));
  const results = [];
  try {
    for (const entry of importReport.records) {
      if (entry.status !== 'READY') {
        results.push({ status: 'REQUIRES_REVIEW', id: entry.record.id, findings: entry.findings });
        continue;
      }
      const block = entry.record;
      const prior = existing.get(block.id);
      if (prior) {
        const same = JSON.stringify(prior) === JSON.stringify(block);
        if (same) {
          results.push({ status: 'REPLAY', id: prior.id, id_origem: prior.id_origem });
        } else {
          const updated = repository.update(block);
          existing.set(updated.id, updated);
          results.push({ status: 'UPDATED', id: updated.id, id_origem: updated.id_origem });
        }
        continue;
      }
      const created = repository.create(block);
      existing.set(created.id, created);
      results.push({ status: 'COMMITTED', id: created.id, id_origem: created.id_origem });
    }
  } finally { store.close(); }
  const report = {
    schema: 'asa-slim.persist-time-blocks-import.v1',
    operation_id: operationId,
    mode: 'CONTROLLED_PERSISTENCE',
    source_report: sourceReport,
    target: dataPath,
    writes_to_asa_core: false,
    backup: fs.existsSync(backupPath) ? backupPath : null,
    status: 'COMMITTED',
    summary: {
      source_count: results.length,
      committed_count: results.filter((item) => item.status === 'COMMITTED').length,
      updated_count: results.filter((item) => item.status === 'UPDATED').length,
      replay_count: results.filter((item) => item.status === 'REPLAY').length,
      requires_review_count: results.filter((item) => item.status === 'REQUIRES_REVIEW').length,
      normalized_id_count: importReport.summary.normalized_id_count || 0
    },
    results,
    generated_at: new Date().toISOString()
  };
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}

main().catch((error) => { console.error(error.message); process.exit(1); });
