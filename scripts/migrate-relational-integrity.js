'use strict';

const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');

const root = path.resolve(__dirname, '..');
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const backupPath = path.join(root, 'data', 'backups', 'asa-slim-relational-integrity-20261208.sqlite');
const receiptPath = path.join(root, 'reports', 'relational-integrity-migration-20261208.json');

function rows(db, sql) {
  const result = db.exec(sql);
  if (!result.length) return [];
  return result[0].values.map((row) => Object.fromEntries(result[0].columns.map((column, index) => [column, row[index]])));
}
function q(value) { return value === undefined ? null : value; }
function parseJson(value, fallback = []) { try { return value ? JSON.parse(value) : fallback; } catch { return fallback; } }
function hasColumn(db, table, column) { return rows(db, `PRAGMA table_info("${table}")`).some((row) => row.name === column); }

async function main() {
  if (!fs.existsSync(dataPath)) throw new Error(`DATABASE_NOT_FOUND: ${dataPath}`);
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  if (!fs.existsSync(backupPath)) fs.copyFileSync(dataPath, backupPath);
  const SQL = await initSqlJs({ locateFile: (file) => require.resolve(`sql.js/dist/${file}`) });
  const db = new SQL.Database(fs.readFileSync(dataPath));
  const before = {
    projects: rows(db, 'SELECT COUNT(*) AS count FROM projects')[0].count,
    tasks: rows(db, 'SELECT COUNT(*) AS count FROM tasks')[0].count,
    time_blocks: rows(db, 'SELECT COUNT(*) AS count FROM time_blocks')[0].count,
    apontamentos: rows(db, 'SELECT COUNT(*) AS count FROM apontamentos')[0].count,
    project_status_state: rows(db, 'SELECT COUNT(*) AS count FROM project_status_state')[0].count,
    project_status_history: rows(db, 'SELECT COUNT(*) AS count FROM project_status_history')[0].count,
    task_reconciliation_state: rows(db, 'SELECT COUNT(*) AS count FROM task_reconciliation_state')[0].count
  };
  const notes = rows(db, 'SELECT id, task_id, task_ids FROM apontamentos');
  const taskReconciliationExpr = hasColumn(db, 'tasks', 'reconciliacao_status') ? "COALESCE(reconciliacao_status,'NORMALIZADA')" : "'NORMALIZADA'";
  const noteReconciliationExpr = hasColumn(db, 'apontamentos', 'reconciliacao_status') ? "COALESCE(reconciliacao_status,'NORMALIZADA')" : "'NORMALIZADA'";
  db.run('PRAGMA foreign_keys = OFF; BEGIN TRANSACTION;');
  try {
    db.run(`CREATE TABLE tasks_new (
      id TEXT PRIMARY KEY, id_origem TEXT, reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA',
      projeto TEXT NOT NULL, project_id TEXT, descricao TEXT NOT NULL, status TEXT NOT NULL,
      tipo TEXT, tipo_fluxo TEXT, continuidade TEXT, fase TEXT, gate TEXT, wbs_id TEXT,
      parent_task_id TEXT, ticket_ref TEXT, data_inclusao TEXT, inicio TEXT, fim TEXT,
      origem TEXT NOT NULL, observacao TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (parent_task_id) REFERENCES tasks_new(id)
    )`);
    db.run(`INSERT INTO tasks_new (id,id_origem,reconciliacao_status,projeto,project_id,descricao,status,tipo,tipo_fluxo,continuidade,fase,gate,wbs_id,parent_task_id,ticket_ref,data_inclusao,inicio,fim,origem,observacao)
      SELECT id,id_origem,${taskReconciliationExpr},projeto,
      CASE WHEN COALESCE(reconciliacao_status,'')='QUARENTENA' THEN NULL ELSE (SELECT id FROM projects WHERE id=tasks.projeto) END,
      descricao,status,tipo,tipo_fluxo,continuidade,fase,gate,wbs_id,parent_task_id,ticket_ref,data_inclusao,inicio,fim,origem,observacao FROM tasks`);
    db.run('ALTER TABLE tasks RENAME TO tasks_legacy_relational; ALTER TABLE tasks_new RENAME TO tasks;');

    db.run(`CREATE TABLE time_blocks_new (
      id TEXT PRIMARY KEY, id_origem TEXT, task_id TEXT NOT NULL, projeto TEXT NOT NULL, tarefa TEXT,
      data TEXT, inicio TEXT NOT NULL, fim TEXT, status TEXT NOT NULL, duracao_horas REAL,
      observacao TEXT, origem TEXT NOT NULL, FOREIGN KEY (task_id) REFERENCES tasks(id)
    )`);
    db.run(`INSERT INTO time_blocks_new SELECT id,id_origem,task_id,projeto,tarefa,data,inicio,fim,status,duracao_horas,observacao,origem FROM time_blocks`);
    db.run('ALTER TABLE time_blocks RENAME TO time_blocks_legacy_relational; ALTER TABLE time_blocks_new RENAME TO time_blocks;');

    db.run(`CREATE TABLE apontamentos_new (
      id TEXT PRIMARY KEY, id_origem TEXT, reconciliacao_status TEXT NOT NULL DEFAULT 'NORMALIZADA',
      projeto TEXT NOT NULL, task_id TEXT, task_ids TEXT NOT NULL DEFAULT '[]', titulo TEXT NOT NULL,
      conteudo TEXT NOT NULL, prioridade TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ABERTA',
      data_fim TEXT, criado_em TEXT NOT NULL, atualizado_em TEXT, convertida_em TEXT,
      origem TEXT NOT NULL, observacao TEXT, inativado_em TEXT,
      FOREIGN KEY (task_id) REFERENCES tasks(id)
    )`);
    db.run(`INSERT INTO apontamentos_new SELECT id,id_origem,${noteReconciliationExpr},projeto,task_id,task_ids,titulo,conteudo,prioridade,status,data_fim,criado_em,atualizado_em,convertida_em,origem,observacao,inativado_em FROM apontamentos`);
    db.run('ALTER TABLE apontamentos RENAME TO apontamentos_legacy_relational; ALTER TABLE apontamentos_new RENAME TO apontamentos;');
    db.run(`CREATE TABLE apontamento_tasks (
      apontamento_id TEXT NOT NULL, task_id TEXT NOT NULL, PRIMARY KEY (apontamento_id, task_id),
      FOREIGN KEY (apontamento_id) REFERENCES apontamentos(id) ON DELETE CASCADE,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE RESTRICT
    )`);
    const link = db.prepare('INSERT OR IGNORE INTO apontamento_tasks (apontamento_id, task_id) VALUES (?, ?)');
    for (const note of notes) {
      const ids = [...new Set([...(note.task_id ? [String(note.task_id)] : []), ...parseJson(note.task_ids, [])].filter(Boolean))];
      for (const taskId of ids) link.run([note.id, taskId]);
    }
    link.free();

    db.run(`CREATE TABLE project_status_state_new AS SELECT * FROM project_status_state WHERE 0`);
    db.run('DROP TABLE project_status_state_new;');
    db.run(`CREATE TABLE project_status_state_new (
      project_id TEXT PRIMARY KEY, status TEXT, administrative_status TEXT NOT NULL, last_activity_at TEXT,
      last_transition_at TEXT, last_event TEXT, source_task_id TEXT, policy_version TEXT NOT NULL,
      alert_json TEXT, source_status TEXT, observations_json TEXT NOT NULL DEFAULT '{}', administrative_reason TEXT,
      origem TEXT NOT NULL, updated_at TEXT NOT NULL, FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (source_task_id) REFERENCES tasks(id)
    )`);
    db.run('INSERT INTO project_status_state_new SELECT * FROM project_status_state');
    db.run('ALTER TABLE project_status_state RENAME TO project_status_state_legacy_relational; ALTER TABLE project_status_state_new RENAME TO project_status_state;');

    db.run(`CREATE TABLE project_status_history_new (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL, event TEXT NOT NULL, status_from TEXT, status_to TEXT,
      administrative_status_from TEXT, administrative_status_to TEXT, effective_at TEXT NOT NULL, actor TEXT NOT NULL,
      rationale TEXT, operation_id TEXT, source_ref TEXT, created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )`);
    db.run('INSERT INTO project_status_history_new SELECT * FROM project_status_history');
    db.run('ALTER TABLE project_status_history RENAME TO project_status_history_legacy_relational; ALTER TABLE project_status_history_new RENAME TO project_status_history;');

    db.run(`CREATE TABLE task_reconciliation_state_new (
      task_id TEXT PRIMARY KEY, classification TEXT NOT NULL, source_presence INTEGER NOT NULL,
      target_presence INTEGER NOT NULL, reconciliation_status TEXT NOT NULL, review_required INTEGER NOT NULL DEFAULT 1,
      source_ref TEXT, target_ref TEXT, rationale TEXT, reviewed_at TEXT, origem TEXT NOT NULL, updated_at TEXT NOT NULL,
      FOREIGN KEY (task_id) REFERENCES tasks(id)
    )`);
    db.run('INSERT INTO task_reconciliation_state_new SELECT * FROM task_reconciliation_state');
    db.run('ALTER TABLE task_reconciliation_state RENAME TO task_reconciliation_state_legacy_relational; ALTER TABLE task_reconciliation_state_new RENAME TO task_reconciliation_state;');
    db.run('DROP TABLE tasks_legacy_relational; DROP TABLE time_blocks_legacy_relational; DROP TABLE apontamentos_legacy_relational; DROP TABLE project_status_state_legacy_relational; DROP TABLE project_status_history_legacy_relational; DROP TABLE task_reconciliation_state_legacy_relational;');
    db.run('PRAGMA user_version = 1; COMMIT; PRAGMA foreign_keys = ON;');
  } catch (error) {
    try { db.run('ROLLBACK;'); } catch { /* preserve original failure */ }
    throw error;
  }
  const fkCheck = rows(db, 'PRAGMA foreign_key_check');
  if (fkCheck.length) throw new Error(`FOREIGN_KEY_CHECK_FAILED: ${JSON.stringify(fkCheck)}`);
  const after = Object.fromEntries(Object.keys(before).map((table) => [table, rows(db, `SELECT COUNT(*) AS count FROM "${table}"`)[0].count]));
  const foreignKeys = rows(db, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").flatMap(({ name }) => rows(db, `PRAGMA foreign_key_list("${name.replace(/"/g, '""')}")`).map((fk) => ({ table_name: name, referenced_table: fk.table, from_column: fk.from, to_column: fk.to })));
  fs.writeFileSync(dataPath, Buffer.from(db.export()));
  const receipt = { schema: 'asa-slim.relational-integrity-migration', version: '1.0.0', mode: 'CONTROLLED_SCHEMA_MIGRATION', persisted: true, executed_at: new Date().toISOString(), backup: backupPath, before, after, foreign_key_count: foreignKeys.length, foreign_keys: foreignKeys, foreign_key_check: 'PASS', user_version: 1 };
  fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ ...receipt, backup: backupPath, receipt: receiptPath }, null, 2));
}

main().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
