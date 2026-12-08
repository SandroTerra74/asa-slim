'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const inventoryPath = path.resolve(__dirname, '../reports/task-reconciliation-inventory-20261208.json');
  const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8').replace(/^\uFEFF/, ''));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  const targetById = new Map(store.listTasks().map((task) => [String(task.id), task]));
  const sourceOnly = inventory.source_only_ids.map((id) => ({ task_id: id, classification: 'SOURCE_ONLY', disposition: 'REQUIRES_REVIEW', proposed_action: 'IMPORT_AFTER_APPROVAL', source_of_truth: 'ASA_CORE' }));
  const targetOnly = inventory.target_only_ids.map((id) => {
    const task = targetById.get(String(id));
    const quarantine = task?.reconciliacao_status === 'QUARENTENA';
    return { task_id: id, classification: quarantine ? 'TARGET_ONLY_QUARANTINE' : 'TARGET_ONLY_LEGACY', disposition: 'REQUIRES_REVIEW', proposed_action: 'PRESERVE_UNTIL_PROVENANCE_DECISION', source_of_truth: 'UNRESOLVED', target_reconciliation_status: task?.reconciliacao_status || null, target_project: task?.projeto || null };
  });
  const mismatches = inventory.field_mismatches.map((item) => ({ ...item, classification: 'FIELD_MISMATCH', disposition: 'REQUIRES_REVIEW', proposed_action: 'PRESERVE_BOTH_VALUES_UNTIL_DECISION' }));
  const report = {
    schema: 'asa-slim.task-reconciliation-dry-run', version: '1.0.0', mode: 'READ_ONLY_DRY_RUN', persisted: false,
    source_inventory: inventoryPath,
    rules: { delete_target_only: false, overwrite_mismatch: false, import_source_only: false, preserve_ambiguous: true },
    summary: { source_only: sourceOnly.length, target_only: targetOnly.length, target_only_quarantine: targetOnly.filter((item) => item.classification === 'TARGET_ONLY_QUARANTINE').length, target_only_legacy: targetOnly.filter((item) => item.classification === 'TARGET_ONLY_LEGACY').length, field_mismatch: mismatches.length, writable_records: 0 },
    source_only: sourceOnly,
    target_only: targetOnly,
    field_mismatches: mismatches
  };
  store.close();
  const out = path.resolve(__dirname, '../reports/task-reconciliation-dry-run-20261208.json');
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify({ ...report.summary, report: out }, null, 2)}\n`);
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
