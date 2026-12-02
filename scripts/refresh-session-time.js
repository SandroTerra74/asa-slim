const fs = require('node:fs');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');

const root = path.resolve(__dirname, '..');
const canonicalRegistry = path.resolve(root, '..', '..', 'asa-core', 'registry');
const dataPath = path.join(root, 'data', 'asa-slim.sqlite');
const operationId = 'session-time-refresh-20261202-002';
const backupPath = path.join(root, 'data', 'backups', `${operationId}.sqlite`);
const outputPath = path.join(root, 'reports', 'refresh-session-time.json');
function readJson(filePath) { return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); }
function writeJson(filePath, value) { fs.mkdirSync(path.dirname(filePath), { recursive: true }); fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
function bind(db, sql, values) { const statement = db.prepare(sql); statement.run(values.map((value) => value === undefined ? null : value)); statement.free(); }

async function main() {
  const sessionSource = readJson(path.join(canonicalRegistry, 'session-state.json'));
  const trackingSource = readJson(path.join(canonicalRegistry, 'time_tracking.json'));
  const activeBlocks = (trackingSource.logs || []).filter((block) => block.status === 'EM_ANDAMENTO');
  if (activeBlocks.length !== 1) throw new Error('CANONICAL_ACTIVE_BLOCK_COUNT_INVALID');
  const sourceBlock = activeBlocks[0];
  const canonicalById = new Map((trackingSource.logs || []).map((block) => [String(block.id), block]));
  if (String(sessionSource.task_ativa) !== String(sourceBlock.task_id)) throw new Error('CANONICAL_SESSION_BLOCK_MISMATCH');
  if (fs.existsSync(dataPath) && !fs.existsSync(backupPath)) { fs.mkdirSync(path.dirname(backupPath), { recursive: true }); fs.copyFileSync(dataPath, backupPath); }
  const store = await new SqliteWasmStore().open();
  const staleActiveBlocks = store.listTimeBlocks().filter((block) => block.status === 'EM_ANDAMENTO' && canonicalById.get(String(block.id))?.status !== 'EM_ANDAMENTO');
  const prior = store.getJournal(operationId);
  if (prior?.status === 'COMMITTED') {
    store.close();
    const replay = { schema: 'asa-slim.refresh-session-time.v1', operation_id: operationId, mode: 'CONTROLLED_REFRESH', status: 'REPLAY', persisted: false, target: dataPath, journal: prior };
    writeJson(outputPath, replay);
    console.log(JSON.stringify({ status: 'REPLAY', operation_id: operationId, report: outputPath }));
    return;
  }
  const session = { id: 'SESSION-CURRENT', id_origem: 'registry/session-state.json', schema_version: sessionSource.schema_version, timestamp: sessionSource.timestamp, estado: sessionSource.estado, resumo: sessionSource.resumo, pendencias: sessionSource.pendencias || [], task_ativa: String(sessionSource.task_ativa), snapshot: sessionSource.snapshot, encoding: sessionSource.encoding, origem: 'asa-core.registry.session-state' };
  const block = { id: String(sourceBlock.id), id_origem: String(sourceBlock.id), task_id: String(sourceBlock.task_id), projeto: sourceBlock.projeto, tarefa: sourceBlock.tarefa ?? null, data: sourceBlock.data ?? null, inicio: sourceBlock.inicio, fim: sourceBlock.fim ?? null, status: sourceBlock.status, duracao_horas: sourceBlock.duracao_horas ?? null, observacao: sourceBlock.observacao ?? null, origem: 'asa-core.registry.time_tracking' };
  const db = store.db;
  try {
    db.run('BEGIN');
    for (const stale of staleActiveBlocks) {
      const canonical = canonicalById.get(String(stale.id));
      bind(db, `UPDATE time_blocks SET task_id = ?, projeto = ?, tarefa = ?, data = ?, inicio = ?, fim = ?, status = ?, duracao_horas = ?, observacao = ? WHERE id = ?`, [canonical.task_id, canonical.projeto, canonical.tarefa ?? null, canonical.data ?? null, canonical.inicio, canonical.fim ?? null, canonical.status, canonical.duracao_horas ?? null, canonical.observacao ?? null, stale.id]);
    }
    bind(db, `INSERT OR IGNORE INTO time_blocks (id, id_origem, task_id, projeto, tarefa, data, inicio, fim, status, duracao_horas, observacao, origem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [block.id, block.id_origem, block.task_id, block.projeto, block.tarefa, block.data, block.inicio, block.fim, block.status, block.duracao_horas, block.observacao, block.origem]);
    bind(db, `INSERT OR REPLACE INTO sessions (id, id_origem, schema_version, timestamp, estado, resumo, pendencias, task_ativa, snapshot, encoding, origem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [session.id, session.id_origem, session.schema_version, session.timestamp, session.estado, session.resumo, JSON.stringify(session.pendencias), session.task_ativa, session.snapshot, session.encoding, session.origem]);
    db.run('COMMIT');
    store.persist();
    const now = new Date().toISOString();
    store.saveJournal({ operation_id: operationId, writer: 'refresh-session-time', status: 'COMMITTED', requested_by: 'operator-local', request_json: JSON.stringify({ session_source: path.join(canonicalRegistry, 'session-state.json'), block_id: block.id }), response_json: JSON.stringify({ session_id: session.id, block_id: block.id }), created_at: now, updated_at: now });
  } catch (error) {
    try { db.run('ROLLBACK'); } catch {}
    store.close();
    throw error;
  }
  store.close();
  const report = { schema: 'asa-slim.refresh-session-time.v1', operation_id: operationId, mode: 'CONTROLLED_REFRESH', status: 'COMMITTED', persisted: true, source_refs: ['asa-core.registry.session-state', 'asa-core.registry.time_tracking'], target: dataPath, writes_to_asa_core: false, backup: fs.existsSync(backupPath) ? backupPath : null, summary: { session_count: 1, block_count: 1, synchronized_stale_blocks: staleActiveBlocks.length, preserved_previous_blocks: true, replay_count: 0 }, refreshed_session: session, refreshed_block: block, generated_at: new Date().toISOString() };
  writeJson(outputPath, report);
  console.log(JSON.stringify({ status: report.status, operation_id: operationId, summary: report.summary, report: outputPath }));
}
main().catch((error) => { console.error(error?.stack || String(error)); process.exit(1); });
