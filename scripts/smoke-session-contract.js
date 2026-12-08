const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TaskRepository } = require('../src/objects/task/task-repository');
const { TimeBlockRepository } = require('../src/objects/time-block/time-block-repository');
const { SessionRepository } = require('../src/objects/session/session-repository');
const { ReconcileSessionDryRun } = require('../src/writers/reconcile-session-dry-run');

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-session-contract-'));
  const store = await new SqliteWasmStore({ dataDir }).open();
  const tasks = new TaskRepository(store);
  const blocks = new TimeBlockRepository(store);
  const sessions = new SessionRepository(store);
  const reconcile = (operation_id) => new ReconcileSessionDryRun({ sessions, tasks, blocks }).preview({
    operation_id, mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test'
  });
  const saveSession = (task_ativa = 'TASK-001') => sessions.save({
    schema_version: '1.0.0', timestamp: '2026-12-08T12:00:00Z', estado: 'ATIVO',
    resumo: 'Contrato de sessão', pendencias: [], task_ativa, snapshot: 'session.md', origem: 'smoke-test'
  });

  tasks.create({ id: 'TASK-001', projeto: 'asa_core_slim', descricao: 'Task de contrato', status: 'PAUSADO', origem: 'smoke-test' });
  saveSession();
  let result = reconcile('SMOKE-SESSION-CONTRACT-001');
  if (result.status !== 'RECONCILED' || result.issues.length || !result.observations.includes('SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK')) throw new Error('ACTIVE_WITHOUT_BLOCK_MUST_BE_OBSERVATION');

  blocks.create({ id: 'BLOCK-001', task_id: 'TASK-001', projeto: 'asa_core_slim', inicio: '08/12/2026 12:00', status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  tasks.update('TASK-001', { status: 'EM_ANDAMENTO' });
  result = reconcile('SMOKE-SESSION-CONTRACT-002');
  if (result.status !== 'RECONCILED' || result.issues.length || result.active_blocks.length !== 1) throw new Error('ALIGNED_ACTIVE_BLOCK_MUST_RECONCILE');

  tasks.update('TASK-001', { status: 'PAUSADO' });
  result = reconcile('SMOKE-SESSION-CONTRACT-003');
  if (result.status !== 'REQUIRES_REVIEW' || !result.issues.includes('SESSION_TASK_STATUS_MISMATCH')) throw new Error('ACTIVE_BLOCK_WITH_PAUSED_TASK_MUST_BLOCK');

  tasks.update('TASK-001', { status: 'EM_ANDAMENTO' });
  tasks.create({ id: 'TASK-002', projeto: 'asa_core_slim', descricao: 'Task divergente', status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  blocks.create({ id: 'BLOCK-002', task_id: 'TASK-002', projeto: 'asa_core_slim', inicio: '08/12/2026 12:30', status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  result = reconcile('SMOKE-SESSION-CONTRACT-003');
  if (result.status !== 'REQUIRES_REVIEW' || !result.issues.includes('MULTIPLE_ACTIVE_BLOCKS') || !result.issues.includes('ACTIVE_BLOCK_TASK_MISMATCH')) throw new Error('MULTIPLE_OR_MISMATCHED_BLOCKS_MUST_BLOCK');

  store.close();
  console.log(JSON.stringify({ status: 'OK', contract: 'session-alignment', scenarios: 4 }));
}

main().catch((error) => { console.error(error); process.exit(1); });
