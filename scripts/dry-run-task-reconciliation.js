'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

async function main() {
  const targetProject = process.env.TASK_RECONCILIATION_TARGET_PROJECT || 'asa_core_slim';
  const inventoryPath = path.resolve(process.env.TASK_RECONCILIATION_INVENTORY_PATH || path.resolve(__dirname, '../reports/task-reconciliation-inventory-20261208.json'));
  const decisionsPath = process.env.TASK_RECONCILIATION_DECISIONS_PATH ? path.resolve(process.env.TASK_RECONCILIATION_DECISIONS_PATH) : null;
  const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8').replace(/^\uFEFF/, ''));
  const decisions = decisionsPath && fs.existsSync(decisionsPath) ? JSON.parse(fs.readFileSync(decisionsPath, 'utf8').replace(/^\uFEFF/, '')) : { decisions: [] };
  const decisionsById = new Map((decisions.decisions || []).map((item) => [String(item.task_id), item]));
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite', persistOnOpen: false }).open();
  const targetById = new Map(store.listTasks().map((task) => [String(task.id), task]));
  const sourceRecordsById = new Map();
  for (const record of inventory.source_records || []) {
    const id = String(record.id);
    if (!sourceRecordsById.has(id)) sourceRecordsById.set(id, []);
    sourceRecordsById.get(id).push(record);
  }
  const sourceOnly = inventory.source_only_ids.map((id) => {
    const source = sourceRecordsById.get(String(id))?.[0] || {};
    const inScope = String(source.projeto || '') === targetProject;
    return {
      task_id: id,
      classification: inScope ? 'SOURCE_ONLY_IN_SCOPE' : 'SOURCE_ONLY_OUT_OF_SCOPE',
      disposition: 'REQUIRES_REVIEW',
      proposed_action: inScope ? 'IMPORT_AFTER_APPROVAL' : 'PRESERVE_OUT_OF_SCOPE',
      source_of_truth: 'ASA_CORE',
      source_project: source.projeto || null,
      target_project: targetProject
    };
  });
  const targetOnly = inventory.target_only_ids.map((id) => {
    const task = targetById.get(String(id));
    const quarantine = task?.reconciliacao_status === 'QUARENTENA';
    let classification = quarantine ? 'TARGET_ONLY_QUARANTINE' : 'TARGET_ONLY_LEGACY';
    let proposedAction = 'PRESERVE_UNTIL_PROVENANCE_DECISION';
    let sourceOfTruth = 'UNRESOLVED';
    if (String(id) === '20261201002') { classification = 'SLIM_SCOPE_TASKLIST_GAP'; proposedAction = 'PRESERVE_AS_SLIM_SCOPE'; sourceOfTruth = 'ASA_CORE_PROJECT_SCOPE'; }
    else if (String(id) === '20260611002') { classification = 'HISTORICAL_RECURRING_TRACKING'; proposedAction = 'PRESERVE_AS_COMPLETED_PROJECT_HISTORY'; sourceOfTruth = 'HISTORICAL_PROJECT_TRACKING'; }
    else if (task?.projeto === 'gestao') { classification = 'GESTAO_ACTIVITY_SCOPE'; proposedAction = 'PRESERVE_AS_GESTAO_ACTIVITY'; sourceOfTruth = 'GESTAO_ACTIVITY_SCOPE'; }
    return { task_id: id, classification, disposition: 'CLASSIFIED', proposed_action: proposedAction, source_of_truth: sourceOfTruth, target_reconciliation_status: task?.reconciliacao_status || null, target_project: task?.projeto || null };
  });
  const mismatches = inventory.field_mismatches.map((item) => {
    const decision = decisionsById.get(String(item.id));
    return decision?.disposition === 'ACCEPTED_PRESERVED'
      ? { ...item, classification: 'FIELD_MISMATCH_ACCEPTED', disposition: 'ACCEPTED_PRESERVED', proposed_action: 'PRESERVE_BOTH_VALUES' }
      : { ...item, classification: 'FIELD_MISMATCH', disposition: 'REQUIRES_REVIEW', proposed_action: 'PRESERVE_BOTH_VALUES_UNTIL_DECISION' };
  });
  const globalSourceProjectTasklistGap = [...sourceRecordsById.entries()]
    .filter(([id, records]) => targetById.get(id)?.projeto === 'core_governance'
      && records.some((record) => record.source_scope === 'GLOBAL_SOURCE')
      && !records.some((record) => String(record.source_file || '').startsWith('registry/projects/')))
    .map(([id]) => ({ task_id: id, classification: 'GLOBAL_SOURCE_PROJECT_TASKLIST_GAP', disposition: 'REQUIRES_REVIEW', proposed_action: 'PRESERVE_GLOBAL_SOURCE_UNTIL_TASKLIST_MIGRATION', source_of_truth: 'ASA_CORE_GLOBAL', target_project: 'core_governance' }));
  const report = {
    schema: 'asa-slim.task-reconciliation-dry-run', version: '1.0.0', mode: 'READ_ONLY_DRY_RUN', persisted: false,
    source_inventory: inventoryPath,
    target_project: targetProject,
    rules: { delete_target_only: false, overwrite_mismatch: false, import_source_only: false, preserve_ambiguous: true, filter_source_only_by_project_scope: true },
    decisions_path: decisionsPath,
    summary: { source_only: sourceOnly.length, source_only_in_scope: sourceOnly.filter((item) => item.classification === 'SOURCE_ONLY_IN_SCOPE').length, source_only_out_of_scope: sourceOnly.filter((item) => item.classification === 'SOURCE_ONLY_OUT_OF_SCOPE').length, target_only: targetOnly.length, target_only_quarantine: targetOnly.filter((item) => item.classification === 'TARGET_ONLY_QUARANTINE').length, target_only_legacy: targetOnly.filter((item) => item.classification === 'TARGET_ONLY_LEGACY').length, slim_scope_tasklist_gap: targetOnly.filter((item) => item.classification === 'SLIM_SCOPE_TASKLIST_GAP').length, historical_recurring_tracking: targetOnly.filter((item) => item.classification === 'HISTORICAL_RECURRING_TRACKING').length, gestao_activity_scope: targetOnly.filter((item) => item.classification === 'GESTAO_ACTIVITY_SCOPE').length, global_source_project_tasklist_gap: globalSourceProjectTasklistGap.length, field_mismatch: mismatches.filter((item) => item.disposition === 'REQUIRES_REVIEW').length, field_mismatch_accepted: mismatches.filter((item) => item.disposition === 'ACCEPTED_PRESERVED').length, writable_records: 0 },
    source_only: sourceOnly,
    target_only: targetOnly,
    global_source_project_tasklist_gap: globalSourceProjectTasklistGap,
    field_mismatches: mismatches
  };
  store.close();
  const out = path.resolve(process.env.TASK_RECONCILIATION_REPORT_PATH || path.resolve(__dirname, '../reports/task-reconciliation-dry-run-20261208.json'));
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify({ ...report.summary, report: out }, null, 2)}\n`);
}
main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
