'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const inventory = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../reports/task-reconciliation-inventory-20261208.json'), 'utf8').replace(/^\uFEFF/, ''));
  const dryRun = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../reports/task-reconciliation-dry-run-20261208.json'), 'utf8').replace(/^\uFEFF/, ''));
  const mismatches = new Set(inventory.field_mismatches.map((item) => String(item.id)));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  const asaRoot = path.resolve(__dirname, '../../../asa-core');
  const sourceIds = new Set();
  for (const entry of fs.readdirSync(path.join(asaRoot, 'registry', 'projects'), { withFileTypes: true }).filter((item) => item.isDirectory())) {
    const file = path.join(asaRoot, 'registry', 'projects', entry.name, 'tasklist.json');
    if (!fs.existsSync(file)) continue;
    for (const task of JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).tasks || []) sourceIds.add(String(task.id));
  }
  const targetIds = new Set(store.listTasks().map((task) => String(task.id)));
  const allIds = new Set([...sourceIds, ...targetIds]);
  const rows = [];
  for (const id of allIds) {
    const sourcePresence = sourceIds.has(id); const targetPresence = targetIds.has(id);
    let classification = 'SOURCE_AND_TARGET'; let rationale = 'Presença coincidente sem divergência registrada.'; let reviewRequired = false;
    if (sourcePresence && !targetPresence) { classification = 'SOURCE_ONLY'; rationale = 'Existe na fonte atual e ainda não no SQLite.'; reviewRequired = true; }
    else if (!sourcePresence && targetPresence) { classification = 'TARGET_ONLY_LEGACY'; rationale = 'Existe no SQLite sem correspondente na fonte atual.'; reviewRequired = true; }
    else if (mismatches.has(id)) { classification = 'FIELD_MISMATCH'; rationale = `Divergência de campos: ${inventory.field_mismatches.find((item) => String(item.id) === id).fields.join(', ')}`; reviewRequired = true; }
    rows.push({ task_id: id, classification, source_presence: sourcePresence, target_presence: targetPresence, reconciliation_status: reviewRequired ? 'REQUIRES_REVIEW' : 'ALINHADA', review_required: reviewRequired, rationale });
  }
  for (const row of rows) store.upsertTaskReconciliationState(row);
  const result = { schema: 'asa-slim.task-reconciliation-import-receipt', version: '1.0.0', persisted: true, imported_classifications: rows.length, matched_without_mismatch: rows.filter((row) => row.classification === 'SOURCE_AND_TARGET').length, source_only: rows.filter((row) => row.classification === 'SOURCE_ONLY').length, target_only: rows.filter((row) => row.classification === 'TARGET_ONLY_LEGACY').length, field_mismatch: rows.filter((row) => row.classification === 'FIELD_MISMATCH').length, table_rows: store.listTaskReconciliationStates().length, source_inventory: inventory.schema, dry_run: dryRun.schema };
  fs.writeFileSync(path.resolve(__dirname, '../reports/task-reconciliation-import-20261208-receipt.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  store.close();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
main().catch((error) => { console.error(error?.stack || error?.message || error || 'UNKNOWN_IMPORT_ERROR'); process.exitCode = 1; });
