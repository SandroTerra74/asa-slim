'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const inventory = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../reports/task-reconciliation-inventory-20261208.json'), 'utf8').replace(/^\uFEFF/, ''));
  const dryRun = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../reports/task-reconciliation-dry-run-20261208.json'), 'utf8').replace(/^\uFEFF/, ''));
  const mismatches = new Set(inventory.field_mismatches.map((item) => String(item.id)));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite' }).open();
  const sourceIds = new Set((inventory.source_records || []).map((task) => String(task.id)));
  const targetIds = new Set(store.listTasks().map((task) => String(task.id)));
  const targetById = new Map(store.listTasks().map((task) => [String(task.id), task]));
  const sourceRecordsById = new Map();
  for (const record of inventory.source_records || []) {
    const id = String(record.id);
    if (!sourceRecordsById.has(id)) sourceRecordsById.set(id, []);
    sourceRecordsById.get(id).push(record);
  }
  const contextualClassifications = new Map([
    ['20261201002', { classification: 'SLIM_SCOPE_TASKLIST_GAP', rationale: 'Task pertence ao escopo do asa_core_slim e ainda nao esta refletida na tasklist canonica.' }],
    ['20260611002', { classification: 'HISTORICAL_RECURRING_TRACKING', rationale: 'Task recorrente de acompanhamento do projeto Assets, ja finalizado.' }]
  ]);
  const allIds = new Set([...sourceIds, ...targetIds]);
  const rows = [];
  for (const id of allIds) {
    const sourcePresence = sourceIds.has(id); const targetPresence = targetIds.has(id);
    let classification = 'SOURCE_AND_TARGET'; let rationale = 'Presença coincidente sem divergência registrada.'; let reviewRequired = false;
    if (sourcePresence && !targetPresence) { classification = 'SOURCE_ONLY'; rationale = 'Existe na fonte atual e ainda não no SQLite.'; reviewRequired = true; }
    else if (!sourcePresence && targetPresence) { classification = 'TARGET_ONLY_LEGACY'; rationale = 'Existe no SQLite sem correspondente na fonte atual.'; reviewRequired = true; }
    else if (mismatches.has(id)) { classification = 'FIELD_MISMATCH'; rationale = `Divergência de campos: ${inventory.field_mismatches.find((item) => String(item.id) === id).fields.join(', ')}`; reviewRequired = true; }
    if (classification === 'SOURCE_AND_TARGET' && targetById.get(id)?.projeto === 'core_governance') {
      const records = sourceRecordsById.get(id) || [];
      if (records.some((record) => record.source_scope === 'GLOBAL_SOURCE') && !records.some((record) => String(record.source_file || '').startsWith('registry/projects/'))) {
        classification = 'GLOBAL_SOURCE_PROJECT_TASKLIST_GAP';
        rationale = 'Task de core_governance preservada na fonte global, sem tasklist própria do projeto.';
        reviewRequired = true;
      }
    }
    if (contextualClassifications.has(id)) {
      classification = contextualClassifications.get(id).classification;
      rationale = contextualClassifications.get(id).rationale;
      reviewRequired = false;
    } else if (targetById.get(id)?.projeto === 'gestao' && classification === 'TARGET_ONLY_LEGACY') {
      classification = 'GESTAO_ACTIVITY_SCOPE';
      rationale = 'Atividade administrativa do escopo gestao, preservada para futura integracao de horas e detalhamento com o Redmine.';
      reviewRequired = false;
    }
    rows.push({ task_id: id, classification, source_presence: sourcePresence, target_presence: targetPresence, reconciliation_status: reviewRequired ? 'REQUIRES_REVIEW' : 'ALINHADA', review_required: reviewRequired, rationale });
  }
  for (const row of rows) store.upsertTaskReconciliationState(row);
  const classificationCounts = rows.reduce((counts, row) => { counts[row.classification] = (counts[row.classification] || 0) + 1; return counts; }, {});
  const result = { schema: 'asa-slim.task-reconciliation-import-receipt', version: '1.0.0', persisted: true, imported_classifications: rows.length, matched_without_mismatch: rows.filter((row) => row.classification === 'SOURCE_AND_TARGET').length, source_only: rows.filter((row) => row.classification === 'SOURCE_ONLY').length, target_only: rows.filter((row) => row.classification === 'TARGET_ONLY_LEGACY').length, field_mismatch: rows.filter((row) => row.classification === 'FIELD_MISMATCH').length, classification_counts: classificationCounts, table_rows: store.listTaskReconciliationStates().length, source_inventory: inventory.schema, dry_run: dryRun.schema };
  fs.writeFileSync(path.resolve(__dirname, '../reports/task-reconciliation-import-20261208-receipt.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  store.close();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
main().catch((error) => { console.error(error?.stack || error?.message || error || 'UNKNOWN_IMPORT_ERROR'); process.exitCode = 1; });
