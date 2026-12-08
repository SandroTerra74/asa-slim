const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TaskRepository } = require('../src/objects/task/task-repository');
const { TimeBlockRepository } = require('../src/objects/time-block/time-block-repository');
const { SessionRepository } = require('../src/objects/session/session-repository');
const { CloseDayDryRun } = require('../src/writers/close-day-dry-run');

async function fixture({ withSession = true, blockCount = 1 } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-close-day-'));
  const store = await new SqliteWasmStore({ dataDir }).open();
  const tasks = new TaskRepository(store);
  const blocks = new TimeBlockRepository(store);
  const sessions = new SessionRepository(store);
  tasks.create({ id: 'TASK-CLOSE-001', projeto: 'asa_core_slim', descricao: 'Task close-day', status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  for (let index = 1; index <= blockCount; index += 1) blocks.create({ id: `BLOCK-CLOSE-00${index}`, task_id: 'TASK-CLOSE-001', projeto: 'asa_core_slim', inicio: `08/12/2026 0${8 + index}:00`, status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  if (withSession) sessions.save({ schema_version: '1.0.0', timestamp: '2026-12-08T12:00:00Z', estado: 'ATIVO', resumo: 'Sessão close-day', pendencias: [], task_ativa: 'TASK-CLOSE-001', snapshot: 'session.md', origem: 'smoke-test' });
  return { store, tasks, blocks, sessions };
}

function previewOf(fixtureSet, operation_id) {
  return new CloseDayDryRun(fixtureSet).preview({ operation_id, mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', data_fechamento: '08/12/2026 17:30' });
}

async function main() {
  const happy = await fixture();
  const preview = previewOf(happy, 'SMOKE-CLOSE-DAY-001');
  if (preview.persisted !== false || preview.status !== 'READY' || preview.plan.blocks[0].to_status !== 'PAUSADO' || preview.plan.session.to_estado !== 'PAUSA_CONSOLIDADA' || preview.plan.session.to_task_ativa !== null) throw new Error('CLOSE_DAY_DRY_RUN_FAILED');
  if (happy.blocks.get('BLOCK-CLOSE-001').status !== 'EM_ANDAMENTO' || happy.sessions.getCurrent().estado !== 'ATIVO') throw new Error('CLOSE_DAY_DRY_RUN_MUTATED_STATE');
  happy.store.close();

  const empty = await fixture({ blockCount: 0 });
  const emptyPreview = previewOf(empty, 'SMOKE-CLOSE-DAY-002');
  if (emptyPreview.status !== 'READY' || emptyPreview.plan.blocks.length !== 0 || emptyPreview.plan.session.to_estado !== 'PAUSA_CONSOLIDADA') throw new Error('CLOSE_DAY_WITHOUT_BLOCK_FAILED');
  empty.store.close();

  const missingSession = await fixture({ withSession: false });
  const missingSessionPreview = previewOf(missingSession, 'SMOKE-CLOSE-DAY-003');
  if (missingSessionPreview.status !== 'REQUIRES_REVIEW' || !missingSessionPreview.issues.includes('SESSION_NOT_FOUND')) throw new Error('CLOSE_DAY_WITHOUT_SESSION_FAILED');
  missingSession.store.close();

  const multiple = await fixture({ blockCount: 2 });
  const multiplePreview = previewOf(multiple, 'SMOKE-CLOSE-DAY-004');
  if (multiplePreview.status !== 'READY' || multiplePreview.plan.blocks.length !== 2) throw new Error('CLOSE_DAY_MULTIPLE_BLOCKS_FAILED');
  if (multiple.blocks.list().some((block) => block.status !== 'EM_ANDAMENTO') || multiple.sessions.getCurrent().estado !== 'ATIVO') throw new Error('CLOSE_DAY_MULTIPLE_BLOCKS_MUTATED_STATE');
  multiple.store.close();
  console.log(JSON.stringify({ status: 'OK', writer: 'close-day', persisted: false, scenarios: 4 }));
}

main().catch((error) => { console.error(error); process.exit(1); });
