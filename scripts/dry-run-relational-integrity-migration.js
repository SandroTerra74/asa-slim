'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

function rows(store, sql) {
  const result = store.db.exec(sql);
  if (!result.length) return [];
  return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]])));
}

async function main() {
  const store = await new SqliteWasmStore({ dataDir: path.resolve(__dirname, '../data'), fileName: 'asa-slim.sqlite', persistOnOpen: false }).open();
  const tableNames = rows(store, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((row) => row.name);
  const foreignKeys = tableNames.flatMap((table) => rows(store, `PRAGMA foreign_key_list("${table.replace(/"/g, '""')}")`).map((row) => ({ table, ...row })));
  const counts = Object.fromEntries(['projects', 'tasks', 'time_blocks', 'apontamentos', 'project_status_state', 'project_status_history', 'task_reconciliation_state'].map((table) => [table, rows(store, `SELECT COUNT(*) AS count FROM "${table}"`)[0]?.count || 0]));
  const orphanTasks = rows(store, "SELECT t.id, t.projeto FROM tasks t LEFT JOIN projects p ON p.id = t.projeto WHERE p.id IS NULL AND COALESCE(t.reconciliacao_status, '') <> 'QUARENTENA'");
  const quarantineTasks = rows(store, "SELECT id, projeto, reconciliacao_status FROM tasks WHERE reconciliacao_status = 'QUARENTENA'");
  const orphanBlocks = rows(store, "SELECT b.id, b.task_id FROM time_blocks b LEFT JOIN tasks t ON t.id = b.task_id WHERE t.id IS NULL");
  const orphanNotes = rows(store, "SELECT a.id, a.task_id FROM apontamentos a LEFT JOIN tasks t ON t.id = a.task_id WHERE a.task_id IS NOT NULL AND t.id IS NULL");
  const orphanStatus = rows(store, "SELECT s.project_id FROM project_status_state s LEFT JOIN projects p ON p.id = s.project_id WHERE p.id IS NULL");
  const orphanHistory = rows(store, "SELECT h.id, h.project_id FROM project_status_history h LEFT JOIN projects p ON p.id = h.project_id WHERE p.id IS NULL");
  const orphanReconciliation = rows(store, "SELECT r.task_id FROM task_reconciliation_state r LEFT JOIN tasks t ON t.id = r.task_id WHERE t.id IS NULL");
  const orphanParents = rows(store, "SELECT t.id, t.parent_task_id FROM tasks t LEFT JOIN tasks p ON p.id = t.parent_task_id WHERE t.parent_task_id IS NOT NULL AND p.id IS NULL");
  const report = {
    schema: 'asa-slim.relational-integrity-preflight',
    version: '1.0.0',
    mode: 'READ_ONLY_DRY_RUN',
    persisted_operational_changes: false,
    generated_at: new Date().toISOString(),
    current_schema: { tables: tableNames, foreign_key_count: foreignKeys.length, foreign_keys: foreignKeys },
    counts,
    findings: {
      orphan_tasks: orphanTasks,
      quarantine_tasks: quarantineTasks,
      orphan_blocks: orphanBlocks,
      orphan_notes: orphanNotes,
      orphan_project_status: orphanStatus,
      orphan_project_history: orphanHistory,
      orphan_reconciliation: orphanReconciliation,
      orphan_parent_tasks: orphanParents
    },
    proposed_constraints: [
      'tasks.project_id REFERENCES projects(id)',
      'tasks.parent_task_id REFERENCES tasks(id)',
      'time_blocks.task_id REFERENCES tasks(id)',
      'apontamentos.task_id REFERENCES tasks(id)',
      'apontamento_tasks.apontamento_id REFERENCES apontamentos(id)',
      'apontamento_tasks.task_id REFERENCES tasks(id)',
      'project_status_state.project_id REFERENCES projects(id)',
      'project_status_history.project_id REFERENCES projects(id)',
      'task_reconciliation_state.task_id REFERENCES tasks(id)'
    ],
    summary: {
      orphan_count: orphanTasks.length + orphanBlocks.length + orphanNotes.length + orphanStatus.length + orphanHistory.length + orphanReconciliation.length + orphanParents.length,
      quarantine_count: quarantineTasks.length,
      current_foreign_key_count: foreignKeys.length,
      ready_for_schema_migration: orphanTasks.length === 0 && orphanBlocks.length === 0 && orphanNotes.length === 0 && orphanStatus.length === 0 && orphanHistory.length === 0 && orphanReconciliation.length === 0 && orphanParents.length === 0
    }
  };
  store.close();
  const output = path.resolve(__dirname, process.env.RELATIONAL_PREFLIGHT_REPORT || '../reports/relational-integrity-preflight-20261208.json');
  fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ ...report.summary, report: output }, null, 2));
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
