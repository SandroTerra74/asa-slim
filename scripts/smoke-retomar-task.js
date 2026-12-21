const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { SqliteWasmStore } = require('../src/storage/sqlite-wasm');
const { TaskRepository } = require('../src/objects/task/task-repository');
const { TimeBlockRepository } = require('../src/objects/time-block/time-block-repository');
const { SessionRepository } = require('../src/objects/session/session-repository');
const { RetomarTaskDryRun } = require('../src/executors/retomar-task-dry-run');
const { RetomarTaskWriter } = require('../src/executors/retomar-task-writer');

async function fixture({ taskStatus = 'PAUSADO', withSalvage = true, activeBlock = false, sessionTask = null, priorContextStatus = null } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asa-slim-retomar-task-'));
  const store = await new SqliteWasmStore({ dataDir }).open();
  const tasks = new TaskRepository(store);
  const blocks = new TimeBlockRepository(store);
  const sessions = new SessionRepository(store);
  const task = tasks.create({ id: 'TASK-RETOMAR-001', projeto: 'asa_core_slim', descricao: 'Task de fixture', status: taskStatus, continuidade: withSalvage ? 'salvaguarda-20261208.md' : null, origem: 'smoke-test' });
  if (sessionTask && priorContextStatus) tasks.create({ id: sessionTask, projeto: 'asa_core_slim', descricao: 'Contexto anterior', status: priorContextStatus, origem: 'smoke-test' });
  if (activeBlock) blocks.create({ id: 'BLOCK-RETOMAR-ACTIVE', task_id: task.id, projeto: task.projeto, inicio: '09/12/2026 15:00', status: 'EM_ANDAMENTO', origem: 'smoke-test' });
  sessions.save({ schema_version: '1.0.0', timestamp: '2026-12-09T18:00:00Z', estado: 'ATIVO', resumo: 'Fixture retomar task', pendencias: [], task_ativa: sessionTask || null, snapshot: 'session.md', origem: 'smoke-test' });
  return { store, tasks, blocks, sessions };
}

function runPreview(fixtureSet, operation_id) {
  return new RetomarTaskDryRun(fixtureSet).preview({ operation_id, task_id: 'TASK-RETOMAR-001', inicio: '09/12/2026 16:00', mode: 'READ_ONLY_DRY_RUN', requested_by: 'smoke-test', observacao: 'Fixture' });
}

async function main() {
  const happy = await fixture({ sessionTask: null });
  const happyPreview = runPreview(happy, 'SMOKE-RETOMAR-TASK-001');
  if (happyPreview.status !== 'READY' || happyPreview.persisted !== false || !happyPreview.observations.includes('SESSION_ACTIVE_WITHOUT_ACTIVE_BLOCK') || happyPreview.plan.block.new_block !== true) throw new Error('RETOMAR_TASK_HAPPY_PATH_FAILED');
  if (happy.blocks.list().length !== 0 || happy.tasks.get('TASK-RETOMAR-001').status !== 'PAUSADO') throw new Error('RETOMAR_TASK_DRY_RUN_MUTATED_STATE');
  happy.store.close();

  const replayShape = await fixture({ taskStatus: 'PLANEJADO', sessionTask: 'TASK-RETOMAR-001' });
  const first = runPreview(replayShape, 'SMOKE-RETOMAR-TASK-002');
  const replay = runPreview(replayShape, 'SMOKE-RETOMAR-TASK-002');
  if (first.status !== 'READY' || replay.status !== 'READY' || first.plan.journal.replay_key !== replay.plan.journal.replay_key) throw new Error('RETOMAR_TASK_REPLAY_SHAPE_FAILED');
  replayShape.store.close();

  const missingSalvage = await fixture({ withSalvage: false, sessionTask: 'TASK-RETOMAR-001' });
  const missingSalvagePreview = runPreview(missingSalvage, 'SMOKE-RETOMAR-TASK-003');
  if (missingSalvagePreview.status !== 'REQUIRES_REVIEW' || !missingSalvagePreview.issues.includes('SALVAGE_REQUIRED')) throw new Error('RETOMAR_TASK_SALVAGE_GUARD_FAILED');
  missingSalvage.store.close();

  const activeBlock = await fixture({ activeBlock: true, sessionTask: 'TASK-RETOMAR-001' });
  const activeBlockPreview = runPreview(activeBlock, 'SMOKE-RETOMAR-TASK-004');
  if (activeBlockPreview.status !== 'REQUIRES_REVIEW' || activeBlockPreview.plan.executable !== false || activeBlockPreview.plan.block !== null || !activeBlockPreview.issues.includes('ACTIVE_BLOCK_EXISTS')) throw new Error('RETOMAR_TASK_ACTIVE_BLOCK_GUARD_FAILED');
  activeBlock.store.close();

  const divergence = await fixture({ taskStatus: 'PLANEJADO', sessionTask: 'OTHER-TASK' });
  const divergencePreview = runPreview(divergence, 'SMOKE-RETOMAR-TASK-005');
  if (divergencePreview.status !== 'REQUIRES_REVIEW' || !divergencePreview.issues.includes('SESSION_TASK_DIVERGENCE')) throw new Error('RETOMAR_TASK_SESSION_DIVERGENCE_FAILED');
  divergence.store.close();

  const replaceableContext = await fixture({ taskStatus: 'PLANEJADO', sessionTask: 'OLD-PAUSED-TASK', priorContextStatus: 'PAUSADO' });
  const replaceablePreview = runPreview(replaceableContext, 'SMOKE-RETOMAR-TASK-006');
  if (replaceablePreview.status !== 'READY' || !replaceablePreview.observations.includes('SESSION_TASK_CONTEXT_REPLACED') || replaceablePreview.plan.executable !== true) throw new Error('RETOMAR_TASK_REPLACEABLE_CONTEXT_FAILED');
  replaceableContext.store.close();

  const writtenFixture = await fixture({ taskStatus: 'PLANEJADO', sessionTask: null });
  const writer = new RetomarTaskWriter(writtenFixture);
  const writeCommand = { operation_id: 'SMOKE-RETOMAR-TASK-WRITE-001', task_id: 'TASK-RETOMAR-001', inicio: '09/12/2026 16:00', requested_by: 'smoke-test', mode: 'WRITE', observacao: 'Retomada persistida' };
  const written = writer.execute(writeCommand);
  const writtenReplay = writer.execute(writeCommand);
  if (written.status !== 'COMMITTED' || writtenReplay.status !== 'REPLAY' || writtenFixture.blocks.list().length !== 1 || writtenFixture.tasks.get('TASK-RETOMAR-001').status !== 'EM_ANDAMENTO' || writtenFixture.sessions.getCurrent().task_ativa !== 'TASK-RETOMAR-001' || written.journal.status !== 'COMMITTED_SYNC_PENDING') throw new Error('RETOMAR_TASK_WRITE_FAILED');
  writtenFixture.store.close();

  const partialFixture = await fixture({ taskStatus: 'PLANEJADO', sessionTask: null });
  const failingTasks = {
    get: (id) => partialFixture.tasks.get(id),
    list: () => partialFixture.tasks.list(),
    update: () => { throw new Error('INJECTED_TASK_UPDATE_FAILURE'); }
  };
  const partialWriter = new RetomarTaskWriter({ ...partialFixture, tasks: failingTasks });
  let partialError = null;
  try { partialWriter.execute({ operation_id: 'SMOKE-RETOMAR-TASK-PARTIAL-001', task_id: 'TASK-RETOMAR-001', inicio: '09/12/2026 16:30', requested_by: 'smoke-test', mode: 'WRITE' }); }
  catch (error) { partialError = error; }
  const partialJournal = partialFixture.store.getJournal('SMOKE-RETOMAR-TASK-PARTIAL-001');
  if (!partialError || partialError.message !== 'INJECTED_TASK_UPDATE_FAILURE' || partialJournal.status !== 'FAILED_PARTIAL' || !JSON.parse(partialJournal.response_json).backup.block || partialFixture.blocks.list().length !== 1 || partialFixture.sessions.getCurrent().task_ativa !== 'null') throw new Error('RETOMAR_TASK_PARTIAL_FAILURE_FAILED');
  partialFixture.store.close();

  console.log(JSON.stringify({ status: 'OK', executor: 'retomar-task', dry_run_scenarios: 5, write: 'COMMITTED_SYNC_PENDING', replay: 'OK', partial_failure: 'FAILED_PARTIAL' }));
}

main().catch((error) => { console.error(error); process.exit(1); });
