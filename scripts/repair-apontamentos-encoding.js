const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { ApontamentoRepository } = require('../src/objects/apontamento/apontamento-repository');

const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const backupDir = path.join(root, 'data', 'backups');
const operationId = 'repair-apontamentos-encoding-20261222-001';
const corrupted = 'Valida��o de cria��o do writer.';
const corrected = 'Validação de criação do writer.';

async function main() {
  const backupPath = path.join(backupDir, `${operationId}.sqlite`);
  fs.mkdirSync(backupDir, { recursive: true });
  if (!fs.existsSync(backupPath)) fs.copyFileSync(dataPath, backupPath);
  const store = await new SqliteWasmStore().open();
  const repository = new ApontamentoRepository(store);
  const repaired = [];
  try {
    for (const note of repository.list()) {
      if (note.conteudo !== corrupted) continue;
      const updated = repository.update(note.id, { conteudo: corrected });
      repaired.push({ id: updated.id, old: corrupted, new: updated.conteudo });
    }
  } finally {
    store.close();
  }
  const report = { schema: 'asa-slim.repair-apontamentos-encoding.v1', operation_id: operationId, status: 'COMMITTED', target: dataPath, backup: backupPath, repaired, generated_at: new Date().toISOString() };
  const reportPath = path.join(root, 'reports', 'repair-apontamentos-encoding.json');
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, repaired_count: repaired.length, report: reportPath }));
}

main().catch((error) => { console.error(error.message); process.exit(1); });
